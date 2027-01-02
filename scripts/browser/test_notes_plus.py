#!/usr/bin/env python3
"""Headless Chrome: Notes labels, status, set list and the 30 days of a deleted recording (MP-5c) at 375 x 812.

Run: python3 -I scripts/browser/test_notes_plus.py   (needs Chrome; CHROME=path to override; SHOTS=dir saves screenshots)
Seeds notes as the app stored them before (no new fields) with made-up audio bytes. The page clock is the test clock
of harness.py: a recording deleted 31 days before it and seen on 30 days since leaves; one that only the clock calls
old, and one deleted 5 days before it, stay.
"""
import base64
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SEED = """(async () => {
  const st = await import('/js/lib/store.js'), p = await import('/js/lib/pieces.js'), nd = await import('/js/lib/note-doc.js');
  const DAY = 86400000, now = Date.now();
  const clip = (id, days) => ({id, type: 'audio/mp4', ms: 5000, created: 1, blob: new Blob([id.repeat(100)], {type: 'audio/mp4'}), ...(days ? {deletedAt: now - days * DAY} : {})});
  const seen = (c, n) => ({...c, seenDays: n, seenDay: Math.floor(now / DAY) - 1});
  let d = nd.save(nd.emptyDoc(), 'nt-a', 'Airline food', 0, now - 2000, 'fd-comedy');
  d = nd.save(d, 'nt-b', 'Cats', 0, now - 1000, 'fd-comedy');
  d = nd.addClip(d, 'nt-a', clip('cl-0', 400), now - 2000);
  for (const c of [seen(clip('cl-1', 31), 30), clip('cl-2', 5), clip('cl-3', 0)]) d = nd.addClip(d, 'nt-b', c, now - 1000);
  st.set('layout', {schema: 1, mode: 'stack', cards: [{cid: 'c-notes', pieceId: null, type: 'notes', collapsed: false, size: 'compact', span: 1, config: {}}]});
  await p.handle('p-c-notes', 'notes', 'doc').write(d);
  return true;
})()"""
DOC = """(async () => { const p = await import('/js/lib/pieces.js'); const d = await p.handle('p-c-notes', 'notes', 'doc').read();
  return {set: d.set || [], notes: Object.fromEntries(d.notes.map((n) => [n.id, {text: n.text, labels: n.labels || [], status: n.status || '', deleted: !!n.deleted,
    clips: (n.audio || []).map((c) => [c.id, !!c.deletedAt, c.blob instanceof Blob ? c.blob.size : 0])}]))}; })()"""
Q = "document.querySelector('.page:not([hidden]) %s')"
ALL = "document.querySelectorAll('.page:not([hidden]) %s')"


def main():
    tmp = tempfile.mkdtemp(prefix="zp-np-")
    c = h.Checks("notes-plus")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)

    def doc():
        return cdp.value(DOC, wait=True)

    def click(sel):
        h.wait_for(cdp, "!!" + Q % sel)
        cdp.value(Q % sel + ".click(); true")
        h.settle(cdp, 300, 8000)

    def put(sel, value, kind="change"):
        cdp.value("(() => { const e = %s; e.focus(); e.value = %r; e.dispatchEvent(new Event(%r, {bubbles: true})); return true; })()" % (Q % sel, value, kind))
        h.settle(cdp, 300, 8000)

    def leave(sel, value, tag):
        """Types into `sel` and leaves the page in the same breath; returns the status line as it was then."""
        h.wait_for(cdp, "!!" + Q % sel)
        status = cdp.value("(() => { const e = %s; e.focus(); e.value = %r; e.dispatchEvent(new Event('input', {bubbles: true})); return %s.textContent; })()" % (Q % sel, value, Q % ".nts-status"))
        open_card(tag)
        return status

    def count(sel):
        return cdp.value(ALL % sel + ".length")

    def shot(name):
        if os.environ.get("SHOTS"):
            cdp.value(Q % ".nts" + ".scrollIntoView(); true")
            Path(os.environ["SHOTS"], f"notes-{name}.png").write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png")["data"]))

    def open_card(tag):
        cdp.call("Page.navigate", url=f"{srv.url}?{tag}#/c/c-notes")
        c.ok(h.wait_for(cdp, "!!" + Q % ".nts-item", timeout=25), f"{tag}: the notes card draws")
        h.settle(cdp, 500, 8000)

    try:
        cdp.call("Page.navigate", url=srv.url + "#/settings")
        h.wait_for(cdp, "!!document.querySelector('[data-bk-save]')", timeout=25)
        c.ok(cdp.value(SEED, wait=True) is True, "seeded old-style notes with recordings")
        open_card("first")
        ids = [x[0] for x in doc()["notes"]["nt-b"]["clips"]]
        c.ok(ids == ["cl-2", "cl-3"], "seen deleted on 31 days: it left, the others stay", str(ids))
        c.ok([x[0] for x in doc()["notes"]["nt-a"]["clips"]] == ["cl-0"], "one clock reading, however late, removes nothing")

        click('[data-act=open][data-id=nt-b]')
        c.ok(count(".nts-clips audio") == 1 and count("[data-act=clipback]") == 1, "one live recording, one to restore")
        click("[data-act=clipdel]")
        c.ok(count(".nts-clips audio") == 0 and count("[data-act=clipback]") == 2, "a deleted recording moves to the list to restore")
        c.ok([x[1:] for x in doc()["notes"]["nt-b"]["clips"]] == [[True, 400], [True, 400]], "its sound stays on the phone", str(doc()["notes"]["nt-b"]))
        open_card("reload")
        click('[data-act=open][data-id=nt-b]')
        c.ok(count("[data-act=clipback]") == 2, "both can still be restored after a reload")
        shot("deleted")
        click("[data-act=clipback]")
        c.ok(count(".nts-clips audio") == 1 and count("[data-act=clipback]") == 1, "Restore brings a recording back")

        put(".nts-labels", "a, b, c, d, e, f, g")
        status = cdp.value(Q % ".nts" + ".textContent")
        c.ok("Not saved as typed: f, g" in status and "Saved on this phone" not in status, "seven labels: says which are not saved")
        click("[data-act=done]")
        c.ok(count(".nts-labels") == 1, "the first Done stays, so the warning is seen")
        put(".nts-state", "ready")
        put(".nts-labels", "travel, Pets")
        n = doc()["notes"]["nt-b"]
        c.ok(n["status"] == "ready" and n["labels"] == ["travel", "Pets"] and n["text"] == "Cats", "status and labels are saved", str(n))
        click("[data-act=done]")
        c.ok("Pets" in cdp.value(Q % ".nts-list" + ".textContent"), "the row shows them")
        put("select[data-filter=status]", "ready")
        c.ok(count(".nts-item") == 1, "filter by status")
        put("select[data-filter=status]", "")
        put("select[data-filter=label]", "travel")
        c.ok(count(".nts-item") == 1, "filter by label")
        put("select[data-filter=label]", "")

        click("[data-act=view][data-view=fd-comedy]")
        put("select[data-set-add]", "nt-a")
        c.ok(cdp.value("document.activeElement.matches('[data-set-add]')"), "focus stays on the list after adding a bit")
        put("select[data-set-add]", "nt-b")
        c.ok(cdp.value("document.activeElement.matches('.nts-min')"), "after the last bit, focus goes to its minutes")
        put(".nts-min", "2", "input")
        c.ok(cdp.value("!!" + Q % ".nts[data-dirty]"), "typed minutes count as unsaved")
        put(".nts-min", "2")
        c.ok(not cdp.value("!!" + Q % ".nts[data-dirty]") and doc()["set"] == [{"id": "nt-a", "min": 2}, {"id": "nt-b"}], "minutes are saved", str(doc()["set"]))
        c.ok("Total: 2 min" in cdp.value(Q % ".nts-total" + ".textContent"), "the total shows")
        click("[data-act=setup][data-id=nt-b]")
        c.ok([x["id"] for x in doc()["set"]] == ["nt-b", "nt-a"], "Up moves a bit", str(doc()["set"]))
        small = cdp.value("[...%s].map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length" % (ALL % ".nts-set button, .nts-set input, .nts-set select, .nts-filter select"))
        c.ok(small == 0, "set list targets are 44 px", str(small))
        c.ok(cdp.value("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll")
        c.ok(cdp.value("document.activeElement.matches('[data-act=setdown][data-id=nt-b]')"), "at the top, focus moves to the other arrow")
        rows = cdp.value("[...%s].map((r) => new Set([...r.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().top))).size)" % (ALL % ".nts-bit"))
        c.ok(rows == [1, 1], "Up, Down and Remove share a row", str(rows))
        shot("set")
        cdp.value("(() => { const e = %s; e.focus(); e.value = '7'; e.dispatchEvent(new Event('input', {bubbles: true})); return true; })()" % (Q % ".nts-min"))
        open_card("typed")
        c.ok(doc()["set"][0] == {"id": "nt-b", "min": 7}, "typed minutes survive an immediate reload", str(doc()["set"]))
        click("[data-act=view][data-view=fd-comedy]")
        for value in ("6", "70", "700"):
            cdp.value("(() => { const e = %s; e.focus(); e.value = %r; e.dispatchEvent(new Event('input', {bubbles: true})); return true; })()" % (Q % ".nts-min", value))
        put(".nts-min", "700")
        warn = cdp.value(Q % ".nts-minwarn" + ".textContent")
        c.ok("700 is not saved" in warn and cdp.value(Q % ".nts-min" + ".value") == "700" and doc()["set"][0] == {"id": "nt-b", "min": 7},
             "700 minutes: said, and the old value stays", warn + str(doc()["set"]))

        for i in range(5):
            click('[data-act=open][data-id=nt-a]')
            status = leave(".nts-labels", f"run{i}, home", f"labels{i}")
            c.ok("Saved" not in status and doc()["notes"]["nt-a"]["labels"] == [f"run{i}", "home"],
                 f"labels typed then reloaded at once are kept ({i + 1}), never Saved before stored", status + str(doc()["notes"]["nt-a"]))
        click('[data-act=open][data-id=nt-a]')
        leave(".nts-state", "working", "state")
        c.ok(doc()["notes"]["nt-a"]["status"] == "working", "a status chosen then reloaded at once is kept")

        click("[data-act=new]")
        put(".nts-state", "idea", "input")
        put(".nts-labels", "later", "input")
        click("[data-act=done]")
        open_card("bare")
        bare = [n for n in doc()["notes"].values() if n["labels"] == ["later"]]
        c.ok(len(bare) == 1 and bare[0]["status"] == "idea" and not bare[0]["deleted"], "a new note without text keeps its labels and status", str(bare))
        before = len(doc()["notes"])
        click("[data-act=new]")
        put(".nts-labels", "first", "input")
        put("textarea", "Then the text", "input")
        click("[data-act=done]")
        made = [n for n in doc()["notes"].values() if n["labels"] == ["first"]]
        c.ok(len(doc()["notes"]) == before + 1 and made[0]["text"] == "Then the text", "labels first, then text: one note", str(made))
        click("[data-act=view][data-view=fd-comedy]")

        click('[data-act=open][data-id=nt-a]')
        click("[data-act=del]")
        click("[data-act=del]")
        c.ok(count(".nts-bit") == 1, "a deleted note leaves the set list")
        click("[data-act=undo]")
        c.ok(count(".nts-bit") == 2, "and returns on Undo")
        kept = doc()["notes"]["nt-b"]["clips"]
        c.ok(len(kept) == 2 and all(x[2] == 400 for x in kept), "every recording still has its sound", str(kept))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
