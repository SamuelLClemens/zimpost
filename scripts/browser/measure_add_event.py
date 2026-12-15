#!/usr/bin/env python3
"""ZP-M5 measuring run (prints numbers; it is not a pass or fail test): "add an event" at 375 x 812.

Real input events over DevTools (Input.dispatchMouseEvent for a tap, Input.insertText for typing), synthetic data only,
a local copy of site/ on 127.0.0.1. It reports:
  taps and typing bursts to a saved event (title only; title and time), machine time from first tap to the event showing
  (NOT human time; the human estimate is in the doc and is labelled ESTIMATED),
  what a wrong input does (empty title, end before start): message text, where focus is, whether typed text is kept,
  what Back does while the form is open, whether a reload keeps the draft, whether a link can open the form,
  smallest tap target of the add path, and the date the form opens on.
Run: python3 -I scripts/browser/measure_add_event.py [shots_dir]    (needs Chrome; about 40 s; one Chrome at a time)
"""
import base64
import json
import shutil
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h  # noqa: E402

SETUP = """(async () => {
  const st = await import('/js/lib/store.js');
  st.set('quiz', {state: 'skipped', at: Date.now()});
  const off = {usa: false, israel: false, jewish: false, christian: false, muslim: false, parsha: false, shabbat: false};
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('calendar', {config: {view: 'week', sets: off, il: false, hebrew: false, moon: false}}), mk('todo')]});
  return true;
})()"""

PAGE = "document.querySelector('.page:not([hidden])')"


def rect(cdp, selector):
    r = cdp.value(f"(() => {{ const e = {PAGE}.querySelector({selector!r}); if (!e) return null; e.scrollIntoView({{block: 'center'}}); "
                  "const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, b.width, b.height]; })()")
    return r


class Tapper:
    def __init__(self, cdp):
        self.cdp, self.taps, self.typed, self.min_target = cdp, 0, 0, 999

    def tap(self, selector):
        r = rect(self.cdp, selector)
        if not r:
            raise RuntimeError("no element " + selector)
        self.min_target = min(self.min_target, round(min(r[2], r[3])))
        for kind in ("mousePressed", "mouseReleased"):
            self.cdp.call("Input.dispatchMouseEvent", type=kind, x=r[0], y=r[1], button="left", clickCount=1)
        self.taps += 1

    def type(self, text):
        self.cdp.call("Input.insertText", text=text)
        self.typed += 1


def event_count(cdp):
    return cdp.value(f"{PAGE}.querySelectorAll('.cal-day-panel .cal-item').length")


def save_path(cdp, srv, title, time_value):
    """Open the form with the round button, type the title, optionally set a time, Save. Returns taps, bursts, ms."""
    t = Tapper(cdp)
    before = event_count(cdp)
    start = time.perf_counter()
    t.tap("[data-act=add][data-type=event]")
    h.wait_for(cdp, f"!!{PAGE}.querySelector('.cal-form') && document.activeElement && document.activeElement.id === 'cf-title'", timeout=8, step=0.05)
    focus_on_title = cdp.value("document.activeElement && document.activeElement.id") == "cf-title"
    t.type(title)
    if time_value:
        # The native time picker cannot be driven in headless Chrome: tap the field (1 tap), then set the value.
        t.tap("#cf-time")
        cdp.value(f"(() => {{ const e = document.getElementById('cf-time'); e.value = {time_value!r}; e.dispatchEvent(new Event('input', {{bubbles: true}})); e.dispatchEvent(new Event('change', {{bubbles: true}})); }})()")
        t.typed += 1
    t.tap(".cal-form button[type=submit]")
    h.wait_for(cdp, f"{PAGE}.querySelector('[data-zone=form]').hidden === true && {PAGE}.querySelectorAll('.cal-day-panel .cal-item').length > {before}", timeout=8, step=0.05)
    ms = round((time.perf_counter() - start) * 1000)
    return {"taps": t.taps, "typing_bursts": t.typed, "machine_ms": ms, "title_has_focus": focus_on_title, "min_target_px": t.min_target,
            "saved": event_count(cdp) > before}


def main():
    shots = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="zp-m5-")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    out = {}

    def shoot(name):
        if shots:
            (shots / f"{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

    try:
        cdp.call("Emulation.setFocusEmulationEnabled", enabled=True)
        cdp.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "!!document.querySelector('.qz') || document.querySelectorAll('.wcard').length > 0")
        cdp.value(SETUP, wait=True)
        cdp.call("Page.navigate", url=srv.url + "?m5=1#/calendar")
        h.wait_for(cdp, f"!!{PAGE} && !!{PAGE}.querySelector('.cal-day-panel')", timeout=60)
        cdp.sleep(500)
        shoot("add-0-calendar")

        # Path A: title only.
        out["A_title_only"] = save_path(cdp, srv, "Dentist", "")
        # Path B: title and a time.
        out["B_title_and_time"] = save_path(cdp, srv, "Lunch with a friend", "12:30")
        shoot("add-1-after-save")
        out["after_save_feedback"] = cdp.value("({bar: (document.querySelector('.snack') || {}).textContent || null})")

        # The form opens on which date, and what is shown at open.
        t = Tapper(cdp)
        t.tap("[data-act=add][data-type=event]")
        h.wait_for(cdp, f"!!{PAGE}.querySelector('.cal-form')", timeout=8, step=0.05)
        out["form_open"] = cdp.value(f"""(() => {{ const f = {PAGE}.querySelector('.cal-form'); const e = f.elements;
          const sel = {PAGE}.querySelector('.cal-strip [aria-pressed=true]');
          return {{date: e.date.value, today: new Date().toISOString().slice(0, 10), more_options_closed: !f.querySelector('details.cal-more').open, scrollH: document.documentElement.scrollHeight, H: innerHeight}}; }})()""")
        shoot("add-2-form-open")

        # Wrong input 1: Save with an empty title.
        t.tap(".cal-form button[type=submit]")
        cdp.sleep(300)
        out["wrong_empty_title"] = cdp.value(f"""(() => {{ const s = document.getElementById('cf-status'); const a = document.activeElement;
          return {{message: s.textContent, role: s.getAttribute('role'), focus_id: a && a.id, form_still_open: !!{PAGE}.querySelector('.cal-form'),
                  title_marked_invalid: document.getElementById('cf-title').getAttribute('aria-invalid')}}; }})()""")
        shoot("add-3-empty-title")
        # Wrong input 2: end before start; the typed text must stay.
        t.tap("#cf-title")
        t.type("Test text that must stay")
        cdp.value("""(() => { const f = document.querySelector('.cal-form'); f.elements.time.value = '15:00'; f.elements.end.value = '14:00'; })()""")
        t.tap(".cal-form button[type=submit]")
        cdp.sleep(300)
        out["wrong_end_before_start"] = cdp.value(f"""(() => {{ const a = document.activeElement; return {{message: document.getElementById('cf-status').textContent,
          focus_id: a && a.id, title_kept: document.getElementById('cf-title').value, form_still_open: !!{PAGE}.querySelector('.cal-form')}}; }})()""")

        # Draft: reload keeps the typed text.
        cdp.call("Page.reload")
        h.wait_for(cdp, f"!!{PAGE} && !!{PAGE}.querySelector('.cal-form')", timeout=40)
        out["reload_keeps_draft"] = cdp.value("document.getElementById('cf-title') && document.getElementById('cf-title').value")

        # Back while the form is open (typed text present).
        before = cdp.value("location.hash")
        cdp.value("history.pushState(null, '', location.href); true")  # make sure a Back target exists inside this page
        cdp.value("history.back(); true")
        cdp.sleep(600)
        out["back_with_form_open"] = cdp.value(f"""({{hash: location.hash, form_open: !!document.querySelector('.cal-form'), url_before: {before!r}}})""")

        # Cancel with text typed: is the draft discarded without a question?
        cdp.call("Page.navigate", url=srv.url + "?m5=2#/calendar")
        h.wait_for(cdp, f"!!{PAGE} && !!{PAGE}.querySelector('.cal-form')", timeout=40)
        t2 = Tapper(cdp)
        t2.tap(".cal-form [data-act=cancel]")
        cdp.sleep(400)
        out["cancel_with_typed_text"] = cdp.value(f"({{form_open: !!{PAGE}.querySelector('.cal-form'), undo_bar: (document.querySelector('.snack') || {{}}).textContent || null}})")

        # Deep link: can an address open the form?
        cdp.call("Page.navigate", url=srv.url + "?m5=3#/calendar/add")
        cdp.sleep(2500)
        out["deep_link_add"] = cdp.value(f"({{hash: location.hash, form_open: !!document.querySelector('.cal-form'), route_page: !!{PAGE}}})")
        cdp.call("Page.navigate", url=srv.url + "?m5=4#/calendar")
        h.wait_for(cdp, f"!!{PAGE} && !!{PAGE}.querySelector('.cal-day-panel')", timeout=40)
        out["deep_link_calendar"] = cdp.value(f"({{hash: location.hash, add_button: !!{PAGE}.querySelector('[data-act=add]')}})")

        out["overflow"] = cdp.value("({scrollW: document.documentElement.scrollWidth, W: innerWidth})")
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    print(json.dumps(out, indent=1))


main()
