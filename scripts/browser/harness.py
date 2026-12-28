"""Headless Chrome test harness (stdlib only, no websocket package, no Node).

Used by scripts/browser/test_*.py. Runs locally (macOS Chrome) and in CI (ubuntu-latest has Chrome).
Provides: a DevTools client, a Chrome launcher, a static server whose served folder can be swapped
(to publish a "new release" while a page is open), and a release builder that copies site/ and
rebuilds asset-manifest.json with scripts/build-manifest.py's own compute().
"""
import base64
import datetime
import http.server
import importlib.util
import json
import os
import shutil
import socket
import struct
import subprocess
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent

# One fixed clock for every test (ENG-2): no test depends on the hour or the day at which it runs.
# Every page starts on CLOCK_DAY (a Wednesday in the middle of a month) at CLOCK_TIME in CLOCK_ZONE and runs on from
# there, with one offset for the whole run, so a reload or a second Chrome never steps back in time.
# ZP_CLOCK=HH:MM moves the start for a run of the suite at another hour (00:10 and 23:50 are the proof runs).
# A test that needs another moment passes clock="HH:MM" or a full "YYYY-MM-DDTHH:MM:SSZ" to start_chrome, or layers
# its own clock on top (test_rtl.py, test_dayline.py): such a clock offsets from this one and lands on its own instant.
# The guard scripts/check_clock.py refuses a test that reads the clock of the machine.
CLOCK_DAY = "2026-12-16"
CLOCK_TIME = "12:00"
CLOCK_ZONE = "UTC"
REAL_CLOCK = "real"   # start_chrome(clock=REAL_CLOCK): only for a test listed with its reason in scripts/check_clock.py
_STARTED = time.time()
UTC = datetime.timezone.utc


def _clock_instant(clock=None):
    """The moment a clock starts at, as a datetime in UTC. None: ZP_CLOCK or CLOCK_TIME on CLOCK_DAY."""
    clock = clock or os.environ.get("ZP_CLOCK") or CLOCK_TIME
    if len(clock) == 5:
        clock = f"{CLOCK_DAY}T{clock}:00Z"
    if not clock.endswith("Z"):
        raise SystemExit(f"FAIL clock {clock!r}: use HH:MM or YYYY-MM-DDTHH:MM:SSZ")
    return datetime.datetime.strptime(clock, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=UTC)


def clock_offset_ms(clock=None, fresh=False):
    """Milliseconds from the machine's clock to the test clock. One value per run: the clock started when this module
    loaded. fresh=True starts it at this call instead (a picture that must be taken inside the first minute)."""
    return int((_clock_instant(clock).timestamp() - (time.time() if fresh else _STARTED)) * 1000)


def now(clock=None):
    """The test clock for Python code: what `new Date()` says in a page right now (datetime in CLOCK_ZONE, UTC)."""
    return datetime.datetime.fromtimestamp(time.time() + clock_offset_ms(clock) / 1000, UTC)


def today(clock=None):
    return now(clock).date()


# `new Date()`, `Date()`, `Date.now()` and a formatter called with no date give the test clock; everything else is the
# real Date (same prototype, so instanceof and stored dates behave). Installed before any page script runs.
CLOCK_JS = """(() => {
  if (window.__zpClock !== undefined) return;
  const Real = Date, off = %d, tick = () => Real.now() + off;
  const Pinned = new Proxy(Real, {
    construct(target, args, newTarget) { return Reflect.construct(target, args.length ? args : [tick()], newTarget === Pinned ? target : newTarget); },
    apply() { return new Real(tick()).toString(); },
    get(target, key) { return key === 'now' ? tick : Reflect.get(target, key); },
  });
  const F = Intl.DateTimeFormat.prototype, format = Object.getOwnPropertyDescriptor(F, 'format').get;
  Object.defineProperty(F, 'format', {configurable: true, get() { const f = format.call(this); return (d) => f(d === undefined ? tick() : d); }});
  for (const name of ['formatToParts']) { const real = F[name]; F[name] = function (d) { return real.call(this, d === undefined ? tick() : d); }; }
  window.Date = Pinned; window.__zpClock = off;
})()"""


def pin_clock(cdp, clock=None, fresh=False):
    """Give one tab the test clock and zone: every document it loads from now on, and the one it shows now."""
    if clock == REAL_CLOCK:
        return
    source = CLOCK_JS % clock_offset_ms(clock, fresh)
    cdp.call("Emulation.setTimezoneOverride", timezoneId=CLOCK_ZONE)
    cdp.call("Page.addScriptToEvaluateOnNewDocument", source=source)
    cdp.value(source)


MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def find_chrome():
    for cand in (os.environ.get("CHROME"), shutil.which("google-chrome"), shutil.which("google-chrome-stable"),
                 shutil.which("chromium"), shutil.which("chromium-browser"), MAC_CHROME):
        if cand and os.path.exists(cand):
            return cand
    raise SystemExit("FAIL no Chrome found (set CHROME=/path/to/chrome)")


class CDP:
    def __init__(self, ws_url):
        host_port, path = ws_url[len("ws://"):].split("/", 1)
        host, port = host_port.rsplit(":", 1)
        self.sock = socket.create_connection((host, int(port)), timeout=90)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{path} HTTP/1.1\r\nHost: {host_port}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        data = b""
        while b"\r\n\r\n" not in data:
            data += self.sock.recv(4096)
        head, self.buf = data.split(b"\r\n\r\n", 1)
        if b" 101 " not in head.split(b"\r\n")[0]:
            raise RuntimeError(head.decode(errors="replace"))
        self.next_id = 0
        self.events = []

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(1 << 20)
            if not chunk:
                raise ConnectionError("DevTools connection closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _send(self, payload, opcode=0x1):
        n = len(payload)
        if n < 126:
            head = struct.pack(">BB", 0x80 | opcode, 0x80 | n)
        elif n < 65536:
            head = struct.pack(">BBH", 0x80 | opcode, 0x80 | 126, n)
        else:
            head = struct.pack(">BBQ", 0x80 | opcode, 0x80 | 127, n)
        mask = os.urandom(4)
        self.sock.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(payload)))

    def _message(self):
        parts = []
        while True:
            b1, b2 = self._read(2)
            n = b2 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._read(8))[0]
            mask = self._read(4) if b2 & 0x80 else None
            payload = self._read(n)
            if mask:
                payload = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
            if b1 & 0x0F == 0x9:
                self._send(payload, 0xA)
                continue
            if b1 & 0x0F == 0x8:
                raise ConnectionError("DevTools closed the connection")
            parts.append(payload)
            if b1 & 0x80:
                return json.loads(b"".join(parts))

    def call(self, method, **params):
        self.next_id += 1
        mid = self.next_id
        self._send(json.dumps({"id": mid, "method": method, "params": params}).encode())
        while True:
            message = self._message()
            if message.get("id") == mid:
                if "error" in message:
                    raise RuntimeError(f"{method}: {message['error']}")
                return message.get("result", {})
            self.events.append(message)

    def value(self, expression, wait=False):
        result = self.call("Runtime.evaluate", expression=expression, returnByValue=True, awaitPromise=wait)
        if "exceptionDetails" in result:
            return {"__exception": result["exceptionDetails"].get("text"), "detail": str(result["exceptionDetails"])[:300]}
        return result.get("result", {}).get("value")

    def sleep(self, ms):
        """Wait inside the page so DevTools events keep flowing into self.events."""
        self.value(f"new Promise(r => setTimeout(r, {int(ms)}))", wait=True)


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_http(url, timeout=30):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                return r.read()
        except OSError:
            time.sleep(0.3)
    raise TimeoutError(url)


def port_of(chrome):
    return next(a.split("=")[1] for a in chrome.args if a.startswith("--remote-debugging-port="))


def open_tab(chrome, clock=None):
    """One more tab of a running Chrome, blank, with the test clock. The only way a test opens a tab (guard `clock`).
    `cdp.target_id` closes it again: close_tab(chrome, cdp)."""
    req = urllib.request.Request(f"http://127.0.0.1:{port_of(chrome)}/json/new?about:blank", method="PUT")
    with urllib.request.urlopen(req, timeout=10) as r:
        target = json.loads(r.read())
    cdp = CDP(target["webSocketDebuggerUrl"])
    cdp.target_id = target["id"]
    cdp.call("Page.enable")
    pin_clock(cdp, clock)
    return cdp


def close_tab(chrome, cdp):
    cdp.sock.close()
    urllib.request.urlopen(f"http://127.0.0.1:{port_of(chrome)}/json/close/{cdp.target_id}", timeout=5).read()


def start_chrome(width=1280, height=800, profile=None, clock=None, fresh=False):
    """A given `profile` reopens the same device storage (a close and reopen of the app).
    The page gets the test clock (see CLOCK_DAY above); `clock` starts it at another moment."""
    port = free_port()
    profile = profile or tempfile.mkdtemp(prefix="zp-prof-")
    args = [find_chrome(), "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
            f"--remote-debugging-port={port}", f"--user-data-dir={profile}", "--no-first-run",
            "--no-default-browser-check", f"--window-size={width},{height}"]
    chrome = subprocess.Popen([*args, "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wait_http(f"http://127.0.0.1:{port}/json/version")
    req = urllib.request.Request(f"http://127.0.0.1:{port}/json/new?about:blank", method="PUT")
    with urllib.request.urlopen(req, timeout=10) as r:
        target = json.loads(r.read())
    cdp = CDP(target["webSocketDebuggerUrl"])
    cdp.call("Page.enable")
    cdp.call("Emulation.setDeviceMetricsOverride", width=width, height=height, deviceScaleFactor=1, mobile=width < 500)
    pin_clock(cdp, clock, fresh)
    return chrome, profile, cdp


def stop_chrome(chrome, profile):
    chrome.terminate()
    try:
        chrome.wait(timeout=8)
    except Exception:
        chrome.kill()
    shutil.rmtree(profile, ignore_errors=True)


class Server:
    """Serves one folder on 127.0.0.1; swap `root` to publish another release while pages stay open."""

    def __init__(self, root):
        self.root = str(root)
        outer = self

        class Handler(http.server.SimpleHTTPRequestHandler):
            def __init__(self, *a, **k):
                super().__init__(*a, directory=outer.root, **k)

            def end_headers(self):
                self.send_header("Cache-Control", "no-cache")
                super().end_headers()

            def log_message(self, *a):
                pass

        class Httpd(http.server.ThreadingHTTPServer):
            # One page load is a burst of about a hundred requests, each on its own connection
            # (HTTP/1.0). The default listen queue of 5 overflows under load and the system
            # resets a connection: one module fails to load and the app never starts.
            request_queue_size = 128

        self.httpd = Httpd(("127.0.0.1", 0), Handler)
        self.port = self.httpd.server_address[1]
        self.url = f"http://127.0.0.1:{self.port}/"
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def close(self):
        self.httpd.shutdown()


def _manifest_module():
    spec = importlib.util.spec_from_file_location("build_manifest", ROOT / "scripts" / "build-manifest.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def build_release(dest, mutate=None):
    """Copy site/ to dest, optionally append a marker to js/app.js, rebuild asset-manifest.json.
    Returns the release version (the service worker cache name suffix)."""
    dest = Path(dest)
    shutil.copytree(ROOT / "site", dest)
    if mutate:
        app = dest / "js" / "app.js"
        app.write_text(app.read_text() + "\n" + mutate + "\n")
    mod = _manifest_module()
    mod.SITE = dest
    m = mod.compute()
    (dest / "asset-manifest.json").write_text(json.dumps(m, indent=1) + "\n")
    return m["version"]


class Checks:
    def __init__(self, name):
        self.name, self.bad, self.n = name, 0, 0

    def ok(self, cond, label, detail=""):
        self.n += 1
        if not cond:
            self.bad += 1
            print(f"FAIL {self.name}: {label} {detail}")
        else:
            print(f"ok   {self.name}: {label}")

    def finish(self):
        print(f"{self.name}: {self.n - self.bad} of {self.n} checks passed")
        raise SystemExit(1 if self.bad else 0)


def wait_for(cdp, expression, timeout=15, step=0.25):
    """Poll a JS expression until it is truthy; returns the last value."""
    deadline = time.time() + timeout
    last = None
    while time.time() < deadline:
        try:
            last = cdp.value(expression, wait=True)
        except (RuntimeError, ConnectionError):
            last = None   # the page is reloading
        if isinstance(last, dict) and "__exception" in last:
            last = None   # the condition threw (no body yet, for example): not ready
        if last:
            return last
        time.sleep(step)
    return last


def open_tiles(cdp):
    """Today draws every card as a closed tile (ZP-TODAY-B). Open them all, as a person taps them, so a test can drive a card."""
    cdp.value("document.querySelectorAll('.stack[data-tiles] .wcard[data-collapsed=\"1\"] .wcard-fold').forEach((b) => b.click()); true")


SETTLE_JS = """new Promise((resolve) => {
  const quiet = %d, limit = performance.now() + %d;
  let last = performance.now();
  const mo = new MutationObserver(() => { last = performance.now(); });
  mo.observe(document, {subtree: true, childList: true, attributes: true, characterData: true});
  const tick = () => {
    const done = performance.now() - last >= quiet;
    if (done || performance.now() > limit) { mo.disconnect(); resolve(done); } else setTimeout(tick, 50);
  };
  tick();
})"""


def settle(cdp, quiet=400, timeout=15000):
    """Wait until the page DOM has had no change for `quiet` ms (a condition, not a fixed wait: a slow machine takes
    longer, never gives a different answer). Returns True when it went quiet, False when `timeout` ms passed first."""
    try:
        return bool(cdp.value(SETTLE_JS % (quiet, timeout), wait=True))
    except (RuntimeError, ConnectionError):
        return False   # the page is reloading
