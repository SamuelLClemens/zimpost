// Service worker of the tales section, scope /tales/. Registered as sw.js?v=<version>; the version comes
// from this folder's asset-manifest.json (scripts/tales/build_manifest.py), never by hand.
// Same rules as the Zimpost worker, with its own names so the two never touch each other:
// a new release installs and WAITS; it takes over (and removes older tales-rel-* caches) only when a
// page asks with {type: "tales-activate"} and every OTHER open /tales/ window answers that it holds no
// unsaved input. Offline stories will live in "tales-media", which no release ever deletes.
const PREFIX = "tales-rel-";
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = PREFIX + VERSION;
const SKIP = new Set(["asset-manifest.json"]);
const LAZY = (f) => f.startsWith("stories/");   // story files are fetched when opened, never installed with the release
const ASK_MS = 1500;                            // a window that does not answer in time counts as unsaved

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const res = await fetch("asset-manifest.json", { cache: "no-store" });
    const manifest = await res.json();
    const urls = ["./"].concat(Object.keys(manifest.files).filter((f) => !SKIP.has(f) && !LAZY(f)));
    const cache = await caches.open(CACHE);
    await cache.addAll(urls.map((u) => new Request(u, { cache: "reload" })));
  })());
});

function isClean(client) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), ASK_MS);
    channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(Boolean(e.data) && e.data.dirty === false); };
    client.postMessage({ type: "tales-dirty?" }, [channel.port2]);
  });
}

async function activateWhenClean(from) {
  const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const mine = wins.filter((c) => new URL(c.url).pathname.startsWith("/tales/") && c.id !== from);
  const answers = await Promise.all(mine.map(isClean));
  if (answers.every(Boolean)) await self.skipWaiting();
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "tales-activate") return;
  if (data.dirty !== false && !data.force) return;
  event.waitUntil(activateWhenClean(event.source ? event.source.id : null));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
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
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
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
