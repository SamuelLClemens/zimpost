#!/usr/bin/env python3
"""Headless Chrome: /oauth/, /tales/ and /checkup/ keep their policy when only the site-wide headers arrive.

Run: python3 -I scripts/browser/test_page_policies.py   (needs Chrome; CHROME=path to override)
The server is a model of the host: it sends the /* headers of site/_headers and nothing else, matches
addresses literally, and finds files by the decoded address. So each page has only what it carries itself,
both at its usual address and at an encoded spelling of it.
1. No request made by the page sends its address as a referrer, on to a probe path.
2. On pages whose rule says form-action 'none', a form submit is refused.
"""
import http.server
import sys
import threading
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h

SITE = h.ROOT / "site"
PAGES = {  # address: (encoded spelling, whether a form submit must be refused)
    "oauth/": ("%6Fauth/", True),
    "checkup/": ("%63heckup/", True),
    "tales/": ("%74ales/", False),
}


def site_wide_headers():
    out, on = [], False
    for line in (SITE / "_headers").read_text(encoding="utf-8").splitlines():
        if line and line[0] != " ":
            on = line.strip() == "/*"
        elif on and line.strip() and not line.strip().startswith("!"):
            out.append(tuple(p.strip() for p in line.strip().split(":", 1)))
    return out


def serve(seen):
    headers = site_wide_headers()

    class Handler(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                          ".js": "text/javascript", ".json": "application/json", ".css": "text/css"}

        def __init__(self, *a, **k):
            super().__init__(*a, directory=str(SITE), **k)

        def do_GET(self):
            seen.append((urllib.parse.unquote(self.path.split("?")[0]), self.headers.get("Referer") or ""))
            super().do_GET()

        def end_headers(self):
            for name, value in headers:
                self.send_header(name, value)
            super().end_headers()

        def log_message(self, *a):
            pass

    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


PROBE = """(async () => {
  let refused = '';
  addEventListener('securitypolicyviolation', (e) => { refused = e.effectiveDirective; });
  await fetch('/manifest.webmanifest?probe');
  const frame = document.createElement('iframe');
  frame.name = 'probe';
  const form = document.createElement('form');
  form.action = '/robots-probe';
  form.target = 'probe';
  document.body.append(frame, form);
  form.submit();
  await new Promise((r) => setTimeout(r, 500));
  return refused;
})()"""


def main():
    c = h.Checks("page-policies")
    seen = []
    httpd, url = serve(seen)
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        for plain, (encoded, forms_refused) in PAGES.items():
            for address in (plain, encoded):
                seen.clear()
                cdp.call("Page.navigate", url="about:blank")
                cdp.sleep(100)
                cdp.call("Page.navigate", url=url + address + "?private=1")
                loaded = h.wait_for(cdp, f"location.href.startsWith('{url}') && document.readyState === 'complete'")
                c.ok(loaded, f"/{address} loads")
                cdp.sleep(800)
                refused = cdp.value(PROBE, wait=True)
                # A module import names the importing script, which is fine; the page's own address is what must not travel.
                sent = [path for path, ref in seen
                        if "private" in ref or urllib.parse.unquote(urllib.parse.urlsplit(ref).path) == "/" + plain]
                c.ok(len(seen) > 1 and not sent, f"/{address}: its address is in no referrer", str(sent[:3]))
                if forms_refused:
                    c.ok(refused == "form-action", f"/{address}: a form submit is refused", repr(refused))
    finally:
        h.stop_chrome(chrome, profile)
        httpd.shutdown()
    c.finish()


if __name__ == "__main__":
    main()
