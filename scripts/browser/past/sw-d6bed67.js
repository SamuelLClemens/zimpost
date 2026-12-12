// Service worker. Registered as sw.js?v=<version> so every content change is a new worker.
// The version comes from asset-manifest.json (built by scripts/build-manifest.py), never by hand.
const PREFIX = "myday-";
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = PREFIX + VERSION;
const SKIP = new Set(["_redirects", "_headers"]);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const res = await fetch("asset-manifest.json", { cache: "no-store" });
    const manifest = await res.json();
    const urls = ["./", "./checkup/"].concat(Object.keys(manifest.files).filter((f) => !SKIP.has(f)));
    const cache = await caches.open(CACHE);
    await cache.addAll(urls.map((u) => new Request(u, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Only release caches are removed. User data lives in localStorage, never here.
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
  if (url.pathname.endsWith("/asset-manifest.json") || url.pathname.endsWith("/sw.js")) return;
  // The sign-in return page is never cached or answered from the cache: always the network.
  if (url.pathname.startsWith("/oauth/") || url.pathname === "/oauth") return;
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === "navigate") {
        const shell = await caches.match("./");
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
