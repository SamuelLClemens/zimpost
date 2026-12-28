#!/usr/bin/env python3
"""Headless Chrome: the site still starts when strings/en.json cannot be fetched (ZP-I18N1).

Run: python3 -I scripts/browser/test_strings_failure.py   (needs Chrome; CHROME=path to override)
The built release has the file removed (the manifest still lists it, the worst case). Checks at 375 px: Home draws its cards,
the header, footer and version line keep their English and the release number, News draws its stories, the Phone Checkup
page keeps its English text and says it could not load the form (no junk steps), the layer counts the missing keys,
and no visible text anywhere is a raw key such as "news.title".
"""
import os
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
import test_news_screen as news
import test_targets as tg

KEYS = r"""(() => {
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.textContent.trim();
    if (/^[a-z]+\.[A-Za-z0-9.]+$/.test(t) && n.parentElement && n.parentElement.getClientRects().length) out.push(t);
  }
  for (const el of document.querySelectorAll('[aria-label], [title], [alt], [placeholder]')) {
    for (const a of ['aria-label', 'title', 'alt', 'placeholder']) { const v = el.getAttribute(a); if (v && /^[a-z]+\.[A-Za-z0-9.]+$/.test(v)) out.push(v); }
  }
  return out;
})()"""


def main():
    tmp = tempfile.mkdtemp(prefix="zp-strfail-")
    c = h.Checks("strings-failure-375")
    h.build_release(Path(tmp) / "site")
    (Path(tmp) / "site" / "strings" / "en.json").unlink()
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Page.addScriptToEvaluateOnNewDocument", source=news.STUB)
        cdp.call("Page.navigate", url=srv.url)
        h.wait_for(cdp, "document.getElementById('version') && /Version [0-9a-f]{10}/.test(document.getElementById('version').textContent)", timeout=25)
        c.ok(cdp.value(tg.SETUP, wait=True) is True, "test layout (twelve cards), key and place are set")
        h.settle(cdp, 600, 8000)
        c.ok(cdp.value(tg.SETUP, wait=True) is True, "setup repeated after start-up")
        cdp.call("Page.navigate", url=srv.url + "?again=1#/")
        up = h.wait_for(cdp, "document.querySelectorAll('.wcard').length >= 12", timeout=25)
        c.ok(bool(up), "Home draws its twelve cards without the strings file", str(cdp.value("document.getElementById('screen').innerText.slice(0, 200)")))
        c.ok(cdp.value("(async () => (await import('/js/lib/i18n.js')).stats().keys)()", wait=True) == 0, "the layer holds no strings (the load failed)")
        c.ok((cdp.value("(async () => (await import('/js/lib/i18n.js')).stats().missingCount)()", wait=True) or 0) > 0, "the missing keys are counted")
        c.ok(bool(h.wait_for(cdp, "/^Version [0-9a-f]{10}$/.test(document.getElementById('version').textContent)", timeout=15)), "the version line keeps its release number", str(cdp.value("document.getElementById('version').textContent")))
        c.ok(cdp.value("[...document.querySelectorAll('header.top a')].map((a) => a.getAttribute('aria-label')).join(',')") == "Zimpost, home,Search,Settings", "header links keep their English")
        c.ok(cdp.value("[...document.querySelectorAll('.wcard-fold')].every((b) => (b.getAttribute('aria-label') || '').length > 3)") is True, "every fold button has a name")
        c.ok(cdp.value("document.querySelector('.cards-h') ? document.querySelector('.cards-h').textContent.trim().length > 0 : false") is True, "the Your cards heading has words")
        bad = cdp.value(KEYS)
        c.ok(bad == [], "Home shows no raw key", str(bad[:5]))
        cdp.call("Page.navigate", url=srv.url + "?n=1#/news")
        c.ok(bool(h.wait_for(cdp, "document.querySelectorAll('.nws-story').length > 0", timeout=25)), "News draws its stories")
        c.ok(cdp.value("[...document.querySelectorAll('.nws-tab')].every((b) => b.textContent.trim().length > 0) && document.querySelectorAll('.nws-tab').length === 5") is True, "News tabs have words")
        bad = cdp.value(KEYS)
        c.ok(bad == [], "News shows no raw key", str(bad[:5]))
        cdp.call("Page.navigate", url=srv.url + "checkup/?c=1")
        c.ok(bool(h.wait_for(cdp, "!document.getElementById('ck-failed').hidden", timeout=15)), "Checkup says it could not load its words")
        c.ok("not a diagnosis" in (cdp.value("document.getElementById('ck-disclaimer').textContent") or ""), "the Checkup disclaimer keeps its English")
        c.ok(cdp.value("document.querySelectorAll('#ck-form select, #ck-plan section').length") == 0, "no form and no plan steps are drawn")
        c.ok(cdp.value("document.querySelector('h1').textContent") == "Phone Checkup", "the Checkup heading keeps its English")
        bad = cdp.value(KEYS)
        c.ok(bad == [], "Checkup shows no raw key", str(bad[:5]))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
