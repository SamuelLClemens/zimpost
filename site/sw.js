// Service worker. Registered as sw.js?v=<version> so every content change is a new worker.
// The version comes from asset-manifest.json (built by scripts/build-manifest.py), never by hand.
//
// A new release installs and then WAITS. It takes over (and removes the old release cache) only
// when a page asks for it with {type: "zp-activate", dirty: false} and every OTHER open window
// answers that it holds no unsaved input (one window, the phone case, needs no question). Until then the old worker keeps serving the old cache, so a page with typed
// text never runs a mix of two releases and never loses the files it still needs.
// The very first install has no old worker and activates on its own.
const PREFIX = "myday-";
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = PREFIX + VERSION;
const SKIP = new Set(["_redirects", "_headers"]);
// The country maps (about 3 MB) are fetched when a story needs one, never installed with the release.
const LAZY = (f) => f.startsWith("data/maps/");
const ASK_MS = 1500;   // a window that does not answer in time counts as unsaved

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const res = await fetch("asset-manifest.json", { cache: "no-store" });
    const manifest = await res.json();
    const urls = ["./", "./checkup/"].concat(Object.keys(manifest.files).filter((f) => !SKIP.has(f) && !LAZY(f)));
    const cache = await caches.open(CACHE);
    await cache.addAll(urls.map((u) => new Request(u, { cache: "reload" })));
  })());
});

// A letter in an address may also be written as %XX and still name the same page. Compare the plain form.
const plain = (p) => p.replace(/%[0-9a-f]{2}/gi, (m) => {
  const c = String.fromCharCode(parseInt(m.slice(1), 16));
  return /[A-Za-z0-9._~-]/.test(c) ? c : m;
});

// Ask one window whether it holds unsaved input. Only a clear "clean" answer counts as clean:
// silence (an old release, a frozen tab) keeps the update waiting.
function isClean(client) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), ASK_MS);
    channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(Boolean(e.data) && e.data.dirty === false); };
    client.postMessage({ type: "zp-dirty?" }, [channel.port2]);
  });
}

// A waiting worker controls no window yet, so includeUncontrolled is needed to see them all.
// The asking window speaks for itself; only the others are asked.
async function activateWhenClean(from) {
  const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  // Windows of the tales section have their own worker and version line: they never hold back a Zimpost update.
  const others = wins.filter((c) => c.id !== from && !plain(new URL(c.url).pathname).startsWith("/tales/"));
  const answers = await Promise.all(others.map(isClean));
  if (answers.every(Boolean)) await self.skipWaiting();
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "zp-activate") return;
  // Unsaved input in the asking window blocks the move, unless its person tapped "Update ready".
  if (data.dirty !== false && !data.force) return;
  event.waitUntil(activateWhenClean(event.source ? event.source.id : null));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Only release caches are removed, and only now that every page agreed to move.
    // User data lives in localStorage and IndexedDB, never here.
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = plain(url.pathname);
  if (path.endsWith("/asset-manifest.json") || path.endsWith("/sw.js")) return;
  // The sign-in return page is never cached or answered from the cache: always the network.
  if (path.startsWith("/oauth/") || path === "/oauth") return;
  // The tales section has its own worker, cache and offline page: this worker never answers for it,
  // so its offline fallback can never show a child the Zimpost shell.
  if (path.startsWith("/tales/") || path === "/tales") return;
  // The sky pictures: the page saves them in a store of their own (js/lib/sky-photo.js), which no update removes.
  if (path.startsWith("/img/sky/")) {
    event.respondWith((async () => {
      const kept = await caches.open("zimpost-sky").then((c) => c.match(req, { ignoreSearch: true })).catch(() => null);
      return kept || fetch(req);
    })());
    return;
  }
  event.respondWith((async () => {
    // Answer from this worker's own release only. While a newer release waits, its cache exists
    // too; a lookup across all caches could hand an old page a file from the new release.
    const cache = await caches.open(CACHE);
    const hit = await cache.match(path === url.pathname ? req : url.origin + path, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === "navigate") {
        const shell = await cache.match("./");
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
