// Pictures for the News stories (ZP-NEWS-IMG, docs/news-design.md 5.3): every story that names a place shows a
// credited Wikimedia Commons photo of that place, or Zimpost's own map of its country; every other story shows
// Zimpost's own drawing (DS-2B). The one publisher photo (PHOTOS-1): a NASA story may show NASA's own picture with
// its credit, fetched by our server from the story link (/api/pic); it falls back to the rules above. No other
// outlet's picture is ever shown.
// Pure parts (placeFor, firstOfEach, createQueue) have no DOM and are tested in scripts/test_news_pics.js.
// The place is only what news-map.js matched in the headline and summary; nothing is guessed. The server is asked
// by place name in a POST body (/api/placepic); one request per place, at most two at a time, at most ten photos on
// a screen (the server allows 60 calls a minute for the whole app), and the queue stops on a key, sign-in, offline
// or rate-limit answer. A slot is patched in place when its answer arrives: the screen is never repainted for it.
import { t } from "./i18n.js";
import { safePicture } from "./daily.js";
import { byId } from "./news-sources.js";
import { renderMap, credit } from "./news-map.js";

export const MAX_PLACE_PHOTOS = 10;
export const MAX_IN_FLIGHT = 2;
// Answers after which more requests are pointless for this screen. "rate_limited" is what api.js calls the 429.
export const STOP_CODES = ["no_key", "unauthorized", "offline", "rate_limited"];
const ASK_MAX = 80;
const PIC_MAX = 600 * 1024;
const LABEL_MAX = 22;
const AUTHOR_MAX = 24;

// The one feed whose own photos may be shown.
export const NASA_FEED = "nasa-releases";

const httpsNasa = (link) => { try { const u = new URL(link); return u.protocol === "https:" && !u.username && !u.password && (u.hostname === "nasa.gov" || u.hostname.endsWith(".nasa.gov")) ? u.href : ""; } catch (err) { return ""; } };

// A NASA picture that may be drawn: a JPEG data URL, a credit that begins "NASA", a story link on nasa.gov.
export function safeNasa(p) {
  if (!p || typeof p !== "object" || typeof p.image !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.image)) return null;
  const page = httpsNasa(p.page);
  if (!page || typeof p.credit !== "string" || !/^NASA(\/|$)/.test(p.credit) || p.credit.length > 80) return null;
  return { image: p.image, credit: p.credit, page };
}

function dataUrl(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return `data:image/jpeg;base64,${btoa(s)}`;
}

const coded = (code) => Object.assign(new Error(code), { code });

// Asks our own server for the picture of one story. Only the story link is sent. Resolves a picture or null; throws
// with a .code that stops the queue (STOP_CODES). deps: { key(), online(), fetch }, so a test can stand in.
export async function askPic(link, deps) {
  const key = deps.key();
  if (!key) throw coded("no_key");
  if (!deps.online()) throw coded("offline");
  let res;
  try {
    res = await deps.fetch("/api/pic", { method: "POST", headers: { "content-type": "application/json", "x-app-key": key }, body: JSON.stringify({ link }), cache: "no-store" });
  } catch (err) { throw coded("offline"); }
  if (res.status === 401) throw coded("unauthorized");
  if (res.status === 429) throw coded("rate_limited");
  if (!res.ok || String(res.headers.get("content-type") || "").split(";")[0] !== "image/jpeg") return null;
  let credit = "";
  try { credit = decodeURIComponent(res.headers.get("x-pic-credit") || ""); } catch (err) { return null; }
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!bytes.length || bytes.length > PIC_MAX) return null;
  return safeNasa({ image: dataUrl(bytes), credit, page: link });
}

// The name to ask Commons for, and the words to show: the first matched region and the country ("Geneva,
// Switzerland"), or the country alone. The label names the region or, with none, the country.
export function placeFor(h, index) {
  if (!h || !index || !Array.isArray(index.countries)) return null;
  const c = index.countries.find((x) => x && x.iso === h.iso);
  if (!c || typeof c.name !== "string" || !c.name) return null;
  const region = Array.isArray(h.regions) && typeof h.regions[0] === "string" ? h.regions[0] : "";
  const full = region ? `${region}, ${c.name}` : c.name;
  const withRegion = !!region && full.length <= ASK_MAX;
  const ask = withRegion ? full : c.name.slice(0, ASK_MAX);
  return { key: ask.toLowerCase(), ask, label: withRegion ? region : c.name, iso: h.iso, regions: Array.isArray(h.regions) ? h.regions : [] };
}

// For a list of place keys (null for a story with no place): true at the first story of each place, so one photo
// is shown per place and the later stories of that place show the map.
export function firstOfEach(keys) {
  const seen = new Set();
  return keys.map((k) => { if (!k || seen.has(k)) return false; seen.add(k); return true; });
}

// fetchOne(ask) -> Promise of a picture or null; it throws an error with a .code on failure. fetch(key, ask)
// answers from memory when the place was asked before (one request per place for the life of the queue), waits in
// line for at most `max` requests at a time, and resolves null at once once `cap` places are used up or after a stop.
export function createQueue(fetchOne, opts = {}) {
  const max = opts.max || MAX_IN_FLIGHT;
  const cap = opts.cap || MAX_PLACE_PHOTOS;
  const memo = new Map();
  const waiting = [];
  let flight = 0;
  let used = 0;
  let stopped = false;
  function settle(job, value) { job.done = true; job.value = value; job.resolve(value); }
  function pump() {
    while (!stopped && flight < max && waiting.length) {
      const job = waiting.shift();
      flight++;
      used++;
      Promise.resolve().then(() => fetchOne(job.ask)).then(
        (p) => { flight--; settle(job, p || null); pump(); },
        (err) => { flight--; if (err && STOP_CODES.includes(err.code)) stopped = true; settle(job, null); pump(); },
      );
    }
    if (stopped) while (waiting.length) settle(waiting.shift(), null);
  }
  return {
    fetch(key, ask) {
      if (memo.has(key)) return memo.get(key).promise;
      if (stopped || used + waiting.length >= cap) return Promise.resolve(null);
      const job = { key, ask, done: false, value: null };
      job.promise = new Promise((resolve) => { job.resolve = resolve; });
      memo.set(key, job);
      waiting.push(job);
      pump();
      return job.promise;
    },
    // Text-only turned on: requests still waiting in line are dropped (and forgotten, so turning it off asks again).
    cancel() { while (waiting.length) { const j = waiting.shift(); memo.delete(j.key); settle(j, null); } },
    // An answer already in memory: { value } or undefined.
    peek(key) { const j = memo.get(key); return j && j.done ? { value: j.value } : undefined; },
    get stopped() { return stopped; },
    get used() { return used; },
  };
}

// ---- our own drawings (DS-2B): static shapes from this file only; colours come from news-media.css ----

const SHAPES = {
  globe: '<circle class="d-fill" cx="80" cy="45" r="30"/><path class="d-line" d="M50 45h60M80 15c-22 17-22 43 0 60M80 15c22 17 22 43 0 60M56 28h48M56 62h48"/><circle class="d-dot" cx="119" cy="22" r="6"/>',
  science: '<circle class="d-dot" cx="80" cy="45" r="8"/><ellipse class="d-line" cx="80" cy="45" rx="40" ry="14"/><ellipse class="d-line" cx="80" cy="45" rx="40" ry="14" transform="rotate(60 80 45)"/><ellipse class="d-line" cx="80" cy="45" rx="40" ry="14" transform="rotate(120 80 45)"/>',
  paper: '<rect class="d-fill" x="48" y="17" width="64" height="56" rx="6"/><path class="d-line" d="M58 30h44M58 42h18M58 52h18M58 62h44"/><rect class="d-dot" x="82" y="39" width="20" height="16" rx="3"/>',
};
const GLOBE = ["world", "top", "europe", "asia", "africa", "middle east", "us and canada", "latin america", "uk", "national"];
export function drawnKind(feedId) {
  const f = byId(feedId);
  const topic = f ? f.topic : "";
  if (GLOBE.includes(topic)) return "globe";
  return /science|health|climate|environment|tech|space/.test(topic) ? "science" : "paper";
}
export const drawnSvg = (kind) => `<svg class="nws-draw" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${SHAPES[kind] || SHAPES.paper}</svg>`;

// ---- markup (strings only; every value goes through esc by the caller's template) ----

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 3).trimEnd()}...` : s);

function span(doc, cls, text) {
  const s = doc.createElement("span");
  s.className = cls;
  s.textContent = text;
  return s;
}
function line(doc, ...parts) {
  const l = doc.createElement("span");
  l.className = "nws-cap-l";
  l.append(...parts);
  return l;
}

function fillPhoto(doc, slot, cap, info, p) {
  const img = doc.createElement("img");
  img.src = p.image;
  img.alt = t("news.pic.photoAlt", { name: info.label });
  img.decoding = "async";
  slot.textContent = "";
  slot.appendChild(img);
  slot.dataset.state = "photo";
  cap.textContent = "";
  // Only the author may be shortened on a narrow screen (the full name is in the title and on the Commons page); the
  // licence always stands in full.
  const l2 = [];
  if (p.artist) {
    const who = span(doc, "nws-cap-e", `${p.artist}${p.licence ? "," : ""}`);
    who.title = p.artist;
    l2.push(who);
  }
  if (p.licence) l2.push(span(doc, "nws-cap-k", `${p.licence}.`));
  if (p.page) {
    const a = doc.createElement("a");
    a.href = p.page;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = t("news.commons");
    l2.push(a);
  }
  cap.append(line(doc, span(doc, "nws-cap-e", t("news.pic.photoCap", { name: clip(info.label, LABEL_MAX) }))), line(doc, ...l2));
}

function fillMap(doc, slot, cap, info, map, shade) {
  slot.textContent = "";
  cap.textContent = "";
  if (!map) {
    slot.innerHTML = drawnSvg("paper");
    slot.dataset.state = "drawn";
    cap.append(line(doc, span(doc, "nws-cap-e", t("news.mapUnavailable"))), line(doc, span(doc, "nws-cap-e", t("news.pic.drawnCap"))));
    return;
  }
  const svg = renderMap(doc, map, shade).querySelector("svg");
  slot.appendChild(svg);
  slot.dataset.state = "map";
  const disputed = map.disputed.length ? ` ${t("news.pic.mapDisputed")}` : "";
  cap.append(
    line(doc, span(doc, "nws-cap-e", `${t("news.pic.mapCap", { name: clip(map.name, LABEL_MAX) })}${disputed}`)),
    line(doc, span(doc, "nws-cap-e", t("news.pic.mapCredit", { credit: credit() }))),
  );
}

function fillNasa(doc, slot, cap, p, onBroken) {
  const img = doc.createElement("img");
  img.alt = t("news.pic.nasaAlt");
  img.decoding = "async";
  // A picture the phone cannot decode gives way to the same box as before.
  img.addEventListener("error", onBroken, { once: true });
  img.src = p.image;
  slot.textContent = "";
  slot.appendChild(img);
  slot.dataset.state = "photo";
  cap.textContent = "";
  const a = doc.createElement("a");
  a.className = "nws-cap-credit";
  a.href = p.page;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.title = p.credit;
  a.appendChild(span(doc, "nws-cap-e", t("news.pic.nasaCredit", { credit: p.credit })));
  cap.append(line(doc, a));
}

// A story that names no place, or a list with no place index: our own drawing, as news-screen-ui.js draws it.
function fillDrawn(doc, slot, cap, info) {
  slot.innerHTML = drawnSvg(info.drawn);
  slot.dataset.state = "drawn";
  cap.textContent = "";
  cap.append(line(doc, span(doc, "nws-cap-e", t("news.pic.drawnCap"))));
  if (info.noPlace) cap.append(line(doc, span(doc, "nws-cap-e", t("news.pic.none"))));
}

// Fills the slots of one painted list. deps: root (the screen host), queue, info(link) -> place info + owner,
// loadMap(iso) -> Promise of a validated map or null, mapNow(iso) -> the map when already loaded (map or null) or
// undefined. A slot whose answer is in memory is filled at once, in the same task as the paint; the others wait
// until they come near the screen. Returns { disconnect }.
export function mount(main, deps) {
  const doc = main.ownerDocument;
  let gone = false;
  let io = null;
  const alive = (slot) => !gone && deps.root.isConnected && slot.isConnected;
  const parts = (slot) => {
    const li = slot.closest(".nws-story");
    const info = li && deps.info(li.dataset.link);
    const cap = li && li.querySelector(":scope > .nws-cap");
    return info && cap ? { info, cap } : null;
  };
  const nasaKey = (link) => `nasa:${link}`;
  function showNasa(slot, p, pic) { fillNasa(doc, slot, p.cap, pic, () => { if (alive(slot)) other(slot, p); }); }
  // Fills at once what memory holds; returns false when an answer is still to come.
  function fromMemory(slot) {
    const p = parts(slot);
    if (!p) return true;
    if (p.info.nasa) {
      const got = deps.queue.peek(nasaKey(p.info.nasa));
      if (!got) return false;
      const safe = safeNasa(got.value);
      if (safe) { showNasa(slot, p, safe); return true; }
      if (!p.info.iso) { fillDrawn(doc, slot, p.cap, p.info); return true; }
    }
    if (p.info.owner) {
      const got = deps.queue.peek(p.info.key);
      if (!got) return false;
      const safe = safePicture(got.value);
      if (safe) { fillPhoto(doc, slot, p.cap, p.info, safe); return true; }
    }
    const m = deps.mapNow(p.info.iso);
    if (m === undefined) return false;
    fillMap(doc, slot, p.cap, p.info, m, p.info.regions);
    return true;
  }
  async function run(slot) {
    const p = parts(slot);
    if (!p) return;
    if (p.info.nasa) {
      const got = safeNasa(await deps.queue.fetch(nasaKey(p.info.nasa), { nasa: p.info.nasa }));
      if (!alive(slot)) return;
      if (got) { showNasa(slot, p, got); return; }
    }
    await other(slot, p);
  }
  // Today's picture for a story: the place photo, else our map, else our drawing.
  async function other(slot, p) {
    if (!p.info.iso) { fillDrawn(doc, slot, p.cap, p.info); return; }
    if (p.info.owner) {
      const pic = await deps.queue.fetch(p.info.key, p.info.ask);
      if (!alive(slot)) return;
      const safe = safePicture(pic);
      if (safe) { fillPhoto(doc, slot, p.cap, p.info, safe); return; }
    }
    const map = await deps.loadMap(p.info.iso);
    if (!alive(slot)) return;
    fillMap(doc, slot, p.cap, p.info, map, p.info.regions);
  }
  const pending = [...main.querySelectorAll(".nws-slot")].filter((s) => !fromMemory(s));
  if (!pending.length) return { disconnect() { gone = true; } };
  if (typeof IntersectionObserver === "undefined") {
    pending.forEach(run);
  } else {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        if (!deps.root.isConnected) { io.disconnect(); return; }
        run(e.target);
      }
    }, { rootMargin: "200px 0px" });
    pending.forEach((s) => io.observe(s));
  }
  return { disconnect() { gone = true; if (io) io.disconnect(); } };
}
