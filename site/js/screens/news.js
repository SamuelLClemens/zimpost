// The News screen (ZP-N1, docs/news-design.md 14.6): route #/news. Sections (Top, World, My places, Topics,
// Saved), a text-only mode, type labels, an end line, and three columns on a wide screen. The phone talks
// only to Zimpost's own server: feeds come through /api/news, a place photo through /api/placepic. Stories are
// parsed with DOMParser and shown through esc(); nothing is inserted as HTML from outside.
import * as store from "../lib/store.js";
import * as layout from "../lib/layout.js";
import * as places from "../lib/places.js";
import * as pieces from "../lib/pieces.js";
import * as sv from "../lib/news-saved.js";
import * as rank from "../lib/news-rank.js";
import { api } from "../lib/api.js";
import { esc } from "../lib/dom.js";
import { DEFAULT_FEEDS, byId } from "../lib/news-sources.js";
import { parse } from "../lib/news-feed.js";
import { group } from "../lib/news-group.js";
import { clock, openLabel } from "../lib/news-label.js";
import { SECTIONS, build } from "../lib/news-sections.js";
import * as nmap from "../lib/news-map.js";
import { sectionHtml, detailHtml, placePicHtml, savedHtml } from "../lib/news-screen-ui.js";

const CHUNK = 12;
const MAX_FEEDS = 24;
const ERRORS = {
  no_key: "Add the app key in Settings to read the news.",
  unauthorized: "The app key was not accepted. Check it in Settings.",
  offline: "You are offline. The news comes back when the phone does.",
  busy: "The news service is busy. Try again in a minute.",
};
const EMPTY = {
  top: "No stories yet.",
  world: "No world stories in your sources yet. Add world feeds in the News card.",
  places: "No story names one of your places. Add a place in Settings.",
  topics: "Your sources have no topic feeds yet. Add some in the News card.",
};

const newsCard = () => layout.cards().find((c) => c.type === "news") || null;

export function render(root) {
  root.dataset.screen = "news";
  const card = newsCard();
  const cfg = card && card.config && Array.isArray(card.config.feeds) ? card.config.feeds : DEFAULT_FEEDS;
  const wanted = cfg.filter((id) => byId(id)).slice(0, MAX_FEEDS);
  const st = { tab: "top", textOnly: store.get("newsTextOnly") === true, stories: [], at: 0, busy: true, error: "", saved: [], detail: "", pics: {}, index: null, maps: new Set(), files: {} };

  root.innerHTML = '<div class="nws"><header class="nws-head"><a class="btn-quiet" href="#/">Home</a><h1 class="nws-name">News</h1><button class="btn-quiet nws-text" type="button" aria-pressed="false">Text only</button></header><nav class="nws-tabs" aria-label="News sections"></nav><div class="nws-main"></div><aside class="nws-detail" aria-label="Story details"></aside></div>';
  const wrap = root.querySelector(".nws");
  const tabs = wrap.querySelector(".nws-tabs");
  const main = wrap.querySelector(".nws-main");
  const side = wrap.querySelector(".nws-detail");
  const toggle = wrap.querySelector(".nws-text");

  const names = () => places.list().map((p) => p.name);
  const groups = () => rank.rank(group(st.stories, { places: names() }), rank.emptyPrefs(), { now: Date.now(), places: names() });
  const endLine = () => `<p class="nws-end">That is today's news.${st.at ? ` Updated ${esc(clock(st.at))}` : ""}</p>`;

  // A story's place hit, from its headline and summary only (news-map.js); null until the index has loaded.
  const hitCache = new Map();
  const hit = (g) => {
    if (!st.index) return null;
    const key = g.lead.link;
    if (!hitCache.has(key)) hitCache.set(key, nmap.matchPlaces(`${g.lead.title} ${g.lead.summary || ""}`, st.index));
    return hitCache.get(key);
  };

  // Fills the map block of every open story. Files come from Zimpost's own server, are validated, and are drawn with
  // createElementNS and textContent; a failure shows a plain note, never a broken map.
  async function mountMaps(all) {
    if (st.textOnly) return;
    const byLink = new Map((all || groups()).map((g) => [g.lead.link, g]));
    for (const li of main.querySelectorAll(".nws-story")) {
      const link = li.dataset.link;
      const g = byLink.get(link);
      const box = li.querySelector(".nws-map");
      const btn = li.querySelector(".nws-map-btn");
      if (!g || !box || !btn) continue;
      const open = st.maps.has(link);
      btn.setAttribute("aria-expanded", String(open));
      box.hidden = !open;
      if (!open || box.firstChild) continue;
      const h = hit(g);
      if (!h) continue;
      box.textContent = "Loading the map...";
      const map = await loadMap(h.iso);
      if (!root.isConnected || !li.isConnected || !st.maps.has(link)) continue;
      box.textContent = "";
      if (map) box.appendChild(nmap.renderMap(document, map, h.regions));
      else { const p = document.createElement("p"); p.className = "nws-note"; p.textContent = "The map is not available now."; box.appendChild(p); }
    }
  }
  async function loadMap(iso) {
    if (st.files[iso] !== undefined) return st.files[iso];
    let m = null;
    try { const r = await fetch(nmap.mapUrl(iso), { credentials: "omit" }); if (r.ok) m = nmap.validMap(await r.json()); } catch (err) { m = null; }
    st.files[iso] = m;
    return m;
  }
  async function loadIndex() {
    try { const r = await fetch("/data/maps/index.json", { credentials: "omit" }); st.index = r.ok ? await r.json() : null; } catch (err) { st.index = null; }
    if (root.isConnected && st.index) paint();
  }

  function paint() {
    wrap.classList.toggle("nws-textonly", st.textOnly);
    toggle.setAttribute("aria-pressed", String(st.textOnly));
    tabs.innerHTML = SECTIONS.map(([id, name]) => `<button class="nws-tab" type="button" data-tab="${id}" aria-pressed="${st.tab === id}">${esc(name)}</button>`).join("");
    if (st.tab === "saved") { main.innerHTML = `<h2 class="nws-h">Saved</h2>${savedHtml(sv.live(st.saved))}`; return; }
    const all = groups();
    const secs = build(st.tab, all, { places: names() });
    let body;
    if (st.busy && !st.stories.length) body = '<p class="nws-note" role="status">Loading the news...</p>';
    else if (st.error && !st.stories.length) body = `<p class="nws-note" role="alert">${esc(st.error)}</p>${/Settings/.test(st.error) ? '<a class="btn" href="#/settings">Open Settings</a>' : ""}`;
    else if (!secs.some((s) => s.groups.length)) body = `<p class="nws-note">${esc(EMPTY[st.tab])}</p>`;
    else body = sectionHtml(secs, Date.now(), (g) => !st.textOnly && !!hit(g)) + endLine();
    const pics = st.tab === "places" && !st.textOnly ? places.list().filter((p) => st.pics[p.id]).map((p) => placePicHtml(st.pics[p.id], p.name)).join("") : "";
    main.innerHTML = `${st.error && st.stories.length ? `<p class="nws-note" role="status">${esc(st.error)} Showing stories from ${esc(clock(st.at))}.</p>` : ""}${pics}${body}<p class="nws-fine">Headlines belong to the outlets; tap one to read it on their site.</p>`;
    const g = st.detail && all.find((x) => x.lead.link === st.detail);
    mountMaps(all);
    side.innerHTML = g ? detailHtml(g, Date.now()) : '<p class="nws-note">Choose Details on a story to see what each outlet says.</p>';
  }

  async function load() {
    st.busy = true;
    try {
      const got = [];
      for (let i = 0; i < wanted.length; i += CHUNK) got.push(...((await api("news", { feeds: wanted.slice(i, i + CHUNK) })).feeds || []));
      const items = [];
      for (const f of got) {
        const feed = byId(f.id);
        const r = f.status === "ok" && feed ? parse(f.xml, feed) : null;
        if (r && !r.error) { items.push(...r.items.filter((s) => !s.time || Date.now() - s.time < 14 * 86400000)); st.at = Math.max(st.at, f.fetchedAt || Date.now()); }
      }
      st.stories = items;
      st.error = items.length ? "" : "The news did not load. Try again in a moment.";
    } catch (err) {
      st.error = ERRORS[err && err.code] || "The news did not load. Try again in a moment.";
    }
    st.busy = false;
    if (root.isConnected) { paint(); loadPics(); }
  }

  // One Commons photo per place through our server, one at a time; never in text-only mode.
  let picBusy = false;
  async function loadPics() {
    if (picBusy || st.textOnly || st.error) return;
    picBusy = true;
    for (const p of places.list()) {
      if (st.pics[p.id] !== undefined || !root.isConnected || st.textOnly) continue;
      try { const r = await api("placepic", { place: p.name }); st.pics[p.id] = r && r.picture ? r.picture : null; } catch (err) { st.pics[p.id] = null; if (err && ["no_key", "unauthorized", "offline"].includes(err.code)) break; }
      if (root.isConnected && st.tab === "places") paint();
    }
    picBusy = false;
  }

  async function loadSaved() {
    if (!card) return;
    try {
      const d = await pieces.handle(card.pieceId || `p-${card.cid}`, "news", "doc").read();
      st.saved = Array.isArray(d && d.saved) ? d.saved : [];
    } catch (err) { st.saved = []; }
    if (root.isConnected && st.tab === "saved") paint();
  }

  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b === toggle) { st.textOnly = !st.textOnly; store.set("newsTextOnly", st.textOnly); paint(); if (!st.textOnly) loadPics(); }
    else if (b.dataset.tab) { st.tab = b.dataset.tab; st.detail = ""; paint(); }
    else if (b.dataset.map) { if (st.maps.has(b.dataset.map)) st.maps.delete(b.dataset.map); else st.maps.add(b.dataset.map); mountMaps(); }
    else if (b.dataset.detail) { st.detail = b.dataset.detail; paint(); }
    else if (b.dataset.feed) { const feed = byId(b.dataset.feed); if (feed) openLabel(root, feed, st.at); }
  });

  paint();
  loadSaved();
  loadIndex();
  return load();
}
