// The News screen (ZP-N1, docs/news-design.md 14.6): route #/news. Sections (Top, World, My places, Topics,
// Saved), a text-only mode, type labels, an end line, and three columns on a wide screen. The phone talks
// only to Zimpost's own server: feeds come through /api/news, a place photo through /api/placepic, the photo
// of a NASA story through /api/pic (PHOTOS-1; only the story link is sent). Stories are
// parsed with DOMParser and shown through esc(); nothing is inserted as HTML from outside.
import * as store from "../lib/store.js";
import * as layout from "../lib/layout.js";
import * as places from "../lib/places.js";
import * as pieces from "../lib/pieces.js";
import * as sv from "../lib/news-saved.js";
import * as rank from "../lib/news-rank.js";
import { api } from "../lib/api.js";
import * as secrets from "../lib/secrets.js";
import { esc } from "../lib/dom.js";
import { once, stamp, isFresh, ageText } from "../lib/fresh.js";
import { t } from "../lib/i18n.js";
import { chosenFeeds, byId } from "../lib/news-sources.js";
import { parse } from "../lib/news-feed.js";
import { group } from "../lib/news-group.js";
import { search } from "../lib/news-search.js";
import { clock, openLabel } from "../lib/news-label.js";
import { SECTIONS, build } from "../lib/news-sections.js";
import * as nmap from "../lib/news-map.js";
import * as npics from "../lib/news-pics.js";
import * as folds from "../lib/folds.js";
import { sectionHtml, detailHtml, placePicHtml, savedHtml } from "../lib/news-screen-ui.js";

const CHUNK = 12;
const MAX_FEEDS = 24;
const FRESH_MS = 15 * 60 * 1000;
// The last answered load is kept on the phone (public headlines only), so opening, return and reconnect fetch
// only past the floor.
const KEPT = "device.newsScreen";
const KEPT_PER_FEED = 30;
// An error is kept as a key and turned into words when it is drawn, so the words follow the language.
const ERRORS = { no_key: "news.error.noKey", unauthorized: "news.error.unauthorized", offline: "news.error.offline", busy: "news.error.busy" };
const GENERIC = "news.error.generic";
const NEEDS_SETTINGS = ["news.error.noKey", "news.error.unauthorized"];

const newsCard = () => layout.cards().find((c) => c.type === "news") || null;

export function render(root) {
  root.dataset.screen = "news";
  const styled = folds.loadStyle();
  const card = newsCard();
  const wanted = chosenFeeds(card && card.config && card.config.feeds).slice(0, MAX_FEEDS);
  const st = { tab: "top", textOnly: store.get("newsTextOnly") === true, stories: [], per: {}, q: "", at: 0, busy: true, error: "", saved: [], hidden: [], detail: "", pics: {}, index: null, maps: new Set(), files: {} };

  root.innerHTML = `<div class="nws"><header class="nws-head"><a class="btn-quiet" href="#/">${esc(t("news.home"))}</a><h2 class="nws-name">${esc(t("news.title"))}</h2><button class="btn-quiet nws-text" type="button" aria-pressed="false">${esc(t("news.textOnly"))}</button></header><nav class="nws-tabs" aria-label="${esc(t("news.sectionsLabel"))}"></nav><div class="nws-col"><form class="nws-search" role="search" autocomplete="off"><label class="nw-sr" for="nws-q">${esc(t("news.search.label"))}</label><input id="nws-q" type="search" maxlength="80" placeholder="${esc(t("news.search.label"))}" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false"></form><div class="nws-main"></div></div><aside class="nws-detail" aria-label="${esc(t("news.detailLabel"))}"></aside></div>`;
  const wrap = root.querySelector(".nws");
  const tabs = wrap.querySelector(".nws-tabs");
  const main = wrap.querySelector(".nws-main");
  const side = wrap.querySelector(".nws-detail");
  const toggle = wrap.querySelector(".nws-text");
  const box = wrap.querySelector(".nws-search input");

  const names = () => places.towns().map((p) => p.name);
  // Places with the same name share one heading (the first one's id), so they fold together.
  const placeShut = (p, shut) => shut.has(`places:${places.towns().find((x) => x.name.toLowerCase() === p.name.toLowerCase()).id}`);
  // Search works only on the stories already loaded on this phone (news-search.js is pure: no network, no storage).
  // Outlets the person hid on the News card stay hidden here too.
  const visible = () => st.stories.filter((s) => { const f = byId(s.feed); return !f || !st.hidden.includes(f.key); });
  const shown = () => (st.q.trim() ? search(visible(), { q: st.q }) : visible());
  const groups = () => rank.newest(group(shown(), { places: names() }), rank.emptyPrefs());
  // The end of the list: the end line, when it was fetched, and the Refresh button (a button, never a pull gesture).
  const when = (at) => (Date.now() - at < 86400000 ? clock(at) : ageText(at));
  const endLine = (done) => `<div class="nws-end">${done ? `<p class="nws-end-t">${esc(t("news.end"))}${st.at ? ` ${esc(t("news.updatedAt", { time: when(st.at) }))}` : ""}</p>` : ""}<button class="btn-quiet nws-refresh" type="button" data-act="refresh"${st.busy ? " disabled" : ""}>${esc(t(st.busy ? "news.refreshing" : "news.refresh"))}</button></div>`;

  // A story's place hit, from its headline and summary only (news-map.js); null until the index has loaded.
  const hitCache = new Map();
  const hit = (g) => {
    if (!st.index) return null;
    const key = g.lead.link;
    if (!hitCache.has(key)) hitCache.set(key, nmap.matchPlaces(`${g.lead.title} ${g.lead.summary || ""}`, st.index));
    return hitCache.get(key);
  };

  // Pictures (ZP-NEWS-IMG and PHOTOS-1, news-pics.js): one request per place or NASA story through one queue, shared
  // with My places, so the cap of 10, two at once and the stop on 429 hold for all of them together.
  const picDeps = { key: () => secrets.appKey(), online: () => navigator.onLine !== false, fetch: (url, init) => fetch(url, init) };
  const queue = npics.createQueue(async (ask) => {
    if (ask.nasa) { await secrets.ready(); return npics.askPic(ask.nasa, picDeps); }
    const r = await api("placepic", { place: ask });
    return r && r.picture ? r.picture : null;
  });
  let indexReady = Promise.resolve();
  let prefsReady = Promise.resolve();
  let picCtl = null;
  const slotInfo = new Map();
  // Each story's picture slot for this paint: undefined (text-only), "plain" (no place index), "none" (names no
  // place), or { key, owner }. The first story of a place in list order owns the photo; later ones get the map.
  // A NASA story is always such an object, with `nasa` (its link), so NASA's own photo can be asked for first.
  const nasaInfo = (g, noPlace) => ({ nasa: g.lead.link, drawn: npics.drawnKind(g.lead.feed), noPlace });
  const isNasa = (g) => g.lead.feed === npics.NASA_FEED;
  function planSlots(secs) {
    slotInfo.clear();
    if (st.textOnly) return () => undefined;
    if (!st.index) {
      for (const g of secs.flatMap((sec) => sec.groups)) if (isNasa(g)) slotInfo.set(g.lead.link, nasaInfo(g, false));
      return (g) => slotInfo.get(g.lead.link) || "plain";
    }
    const all = secs.flatMap((sec) => sec.groups);
    const found = all.map((g) => { const h = hit(g); return h ? npics.placeFor(h, st.index) : null; });
    const first = npics.firstOfEach(found.map((p) => (p ? p.key : null)));
    const plan = new Map();
    all.forEach((g, i) => {
      if (!found[i] && !isNasa(g)) { plan.set(g.lead.link, "none"); return; }
      const info = { ...(found[i] ? { ...found[i], owner: first[i] } : {}), ...(isNasa(g) ? nasaInfo(g, !found[i]) : {}) };
      slotInfo.set(g.lead.link, info);
      plan.set(g.lead.link, info);
    });
    return (g) => plan.get(g.lead.link);
  }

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
      box.textContent = t("news.mapLoading");
      const map = await loadMap(h.iso);
      if (!root.isConnected || !li.isConnected || !st.maps.has(link)) continue;
      box.textContent = "";
      if (map) box.appendChild(nmap.renderMap(document, map, h.regions));
      else { const p = document.createElement("p"); p.className = "nws-note"; p.textContent = t("news.mapUnavailable"); box.appendChild(p); }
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
  }

  // A repaint replaces the list; a fold button that had the focus gets it back.
  function paint() {
    const had = main.contains(document.activeElement) ? document.activeElement.dataset : {};
    draw();
    if (!had.fold && !had.foldall) return;
    const again = [...main.querySelectorAll("button")].find((b) => (had.fold ? b.dataset.fold === had.fold : b.dataset.foldall === had.foldall));
    if (again) again.focus({ preventScroll: true });
  }

  function draw() {
    if (picCtl) { picCtl.disconnect(); picCtl = null; }
    wrap.classList.toggle("nws-textonly", st.textOnly);
    toggle.setAttribute("aria-pressed", String(st.textOnly));
    tabs.innerHTML = SECTIONS.map(([id, key]) => `<button class="nws-tab" type="button" data-tab="${id}" aria-pressed="${st.tab === id}">${esc(t(key))}</button>`).join("");
    if (st.tab === "saved") { main.innerHTML = `<h2 class="nws-h">${esc(t("news.saved"))}</h2>${savedHtml(sv.live(st.saved), !st.textOnly)}`; return; }
    const all = groups();
    const searching = !!st.q.trim();
    wrap.classList.toggle("nws-searching", searching);
    tabs.querySelectorAll(".nws-tab").forEach((b) => b.setAttribute("aria-pressed", String(!searching && st.tab === b.dataset.tab)));
    const placeIds = new Map([...places.towns()].reverse().map((p) => [p.name, p.id]));
    const secs = searching ? [{ heading: "", groups: all }] : build(st.tab, all, { places: names(), placeIds });
    const shut = folds.folded("news");
    const open = secs.filter((s) => !(s.heading && shut.has(s.id)));
    const bar = secs.some((s) => s.heading) ? folds.foldBarHtml(esc(t("home.foldAll")), esc(t("home.openAll"))) : "";
    let body;
    const emptyTab = st.stories.length ? st.tab : "top";   // no story at all reads the same on every tab
    if (st.busy && !st.stories.length) body = `<p class="nws-note" role="status">${esc(t("news.loading"))}</p>`;
    else if (st.error && !st.stories.length) body = `<p class="nws-note" role="alert">${esc(t(st.error))}</p>${NEEDS_SETTINGS.includes(st.error) ? `<a class="btn" href="#/settings">${esc(t("news.openSettings"))}</a>` : ""}${endLine(false)}`;
    else if (!secs.some((s) => s.groups.length)) body = `<p class="nws-note" role="status">${esc(searching ? t("news.search.none") : t(`news.empty.${emptyTab}`))}</p>${endLine(false)}`;
    else body = (searching ? `<p class="nws-note" role="status">${esc(t("news.search.count", { n: all.length }))}</p>` : "") + bar + sectionHtml(secs, Date.now(), (g) => !st.textOnly && !!hit(g), !searching && st.tab === "top", planSlots(open), shut) + endLine(!searching);
    const pics = st.tab === "places" && !st.textOnly ? places.towns().filter((p) => st.pics[p.id] && !placeShut(p, shut)).map((p) => placePicHtml(st.pics[p.id], p.name)).join("") : "";
    main.innerHTML = `${st.error && st.stories.length ? `<p class="nws-note" role="status">${esc(t(st.error))} ${esc(t("news.showingFrom", { time: when(st.at) }))}</p>` : ""}${pics}${body}<p class="nws-fine">${esc(t("news.fine"))}</p>`;
    const g = st.detail && all.find((x) => x.lead.link === st.detail);
    mountMaps(all);
    picCtl = npics.mount(main, { root, queue, info: (link) => slotInfo.get(link), loadMap, mapNow: (iso) => st.files[iso] });
    side.innerHTML = g ? detailHtml(g, Date.now()) : `<p class="nws-note">${esc(t("news.detailHint"))}</p>`;
  }

  // Each feed keeps its own stories and time. A feed that did not answer keeps what was shown before, or what the
  // News card already keeps on this device.
  const stored = () => store.get(KEPT) || {};
  function kept(id) {
    const f = (stored().feeds || {})[id] || (card ? ((store.get(`device.${card.cid}`) || {}).feeds || {})[id] : null);
    const items = f && Array.isArray(f.items) ? f.items.filter((s) => s && s.feed === id && typeof s.title === "string" && String(s.link).startsWith("https://")) : [];
    return items.length ? { at: f.at || 0, items } : null;
  }
  function useKept() {
    for (const id of wanted) if (!st.per[id]) { const k = kept(id); if (k) st.per[id] = k; }
    const have = wanted.map((id) => st.per[id]).filter(Boolean);
    st.stories = have.flatMap((f) => f.items);
    const times = have.map((f) => f.at).filter(Boolean);
    st.at = times.length ? Math.min(...times) : 0;
  }

  async function load(force) {
    if (st.busy && st.stories.length) return;
    st.busy = true;
    if (st.stories.length) paint();
    const last = stored();
    // The same sources asked less than 15 minutes ago: show what was kept. A tap on Refresh always asks.
    const skip = !force && last.ids === String(wanted) && isFresh(last.at, FRESH_MS);
    if (!skip) try {
      const got = [];
      let read = 0;   // feeds that answered with a readable document, even an empty one
      for (let i = 0; i < wanted.length; i += CHUNK) {
        const feeds = wanted.slice(i, i + CHUNK);
        got.push(...((await once(`news|${feeds}`, () => api("news", { feeds }), force)).feeds || []));
      }
      for (const f of got) {
        const feed = byId(f.id);
        const r = f.status === "ok" && feed ? parse(f.xml, feed) : null;
        if (r && !r.error) { read++; st.per[f.id] = { at: stamp(f), items: r.items.filter((s) => !s.time || Date.now() - s.time < 14 * 86400000) }; }
      }
      st.error = read ? "" : GENERIC;
      if (read) {
        useKept();   // a feed that did not answer keeps its old stories in what is stored
        const feeds = Object.fromEntries(Object.entries(st.per).map(([id, f]) => [id, { at: f.at, items: f.items.slice(0, KEPT_PER_FEED) }]));
        store.set(KEPT, { at: Date.now(), ids: String(wanted), feeds });
      }
    } catch (err) {
      st.error = ERRORS[err && err.code] || GENERIC;
    }
    useKept();
    await Promise.all([indexReady, styled, prefsReady]);   // the first paint of the stories knows each picture slot and heading size, so nothing jumps
    st.busy = false;
    if (root.isConnected) { paint(); loadPics(); }
  }

  // One Commons photo per My places place through the same queue (it counts against the same cap); never in text-only mode.
  let picBusy = false;
  let picAgain = false;   // a place was opened, or a queued request dropped, while the loop ran: go round once more
  let drops = 0;          // how often folding dropped the queued requests
  async function loadPics() {
    if (picBusy) { picAgain = true; return; }
    if (st.textOnly || st.error) return;
    picBusy = true;
    for (const p of places.towns()) {
      if (st.pics[p.id] !== undefined || !root.isConnected || st.textOnly || placeShut(p, folds.folded("news"))) continue;
      const before = drops;
      const pic = await queue.fetch(p.name.toLowerCase(), p.name);
      if (st.textOnly) break;   // dropped by text-only; asked again when it is turned off
      if (drops !== before && !queue.peek(p.name.toLowerCase())) { picAgain = true; continue; }   // dropped, not answered
      st.pics[p.id] = pic;
      if (queue.stopped) break;
      if (root.isConnected && st.tab === "places") paint();
    }
    picBusy = false;
    if (picAgain) { picAgain = false; loadPics(); }
  }

  function fold(ids, on) {
    folds.setFolded("news", ids, on);
    // Requests still waiting in line may belong to what was just folded: drop them all; the repaint asks for the open ones.
    if (on) { drops++; queue.cancel(); }
    paint();
    if (!on) loadPics();
  }

  async function loadSaved() {
    if (!card) return;
    try {
      const d = await pieces.handle(card.pieceId || `p-${card.cid}`, "news", "doc").read();
      st.saved = Array.isArray(d && d.saved) ? d.saved : [];
      st.hidden = rank.normalise(d && d.prefs).hidden;
    } catch (err) { st.saved = []; }
    if (root.isConnected && (st.tab === "saved" || (st.hidden.length && !st.busy))) paint();
  }

  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b === toggle) { st.textOnly = !st.textOnly; store.set("newsTextOnly", st.textOnly); if (st.textOnly) queue.cancel(); paint(); if (!st.textOnly) loadPics(); }
    else if (b.dataset.fold) fold([b.dataset.fold], b.getAttribute("aria-expanded") === "true");
    else if (b.dataset.foldall) fold([...main.querySelectorAll("[data-fold]")].map((x) => x.dataset.fold), b.dataset.foldall === "fold");
    else if (b.dataset.tab) { st.tab = b.dataset.tab; st.detail = ""; st.q = ""; box.value = ""; mark(); paint(); }
    else if (b.dataset.act === "refresh") load(true);
    else if (b.dataset.map) { if (st.maps.has(b.dataset.map)) st.maps.delete(b.dataset.map); else st.maps.add(b.dataset.map); mountMaps(); }
    else if (b.dataset.detail) { st.detail = b.dataset.detail; paint(); }
    else if (b.dataset.feed) { const feed = byId(b.dataset.feed); if (feed) openLabel(root, feed, st.at); }
  });

  // Typed search text counts as unsaved input for the update check, and it is kept while the tab is hidden.
  const mark = () => { if (box.value.trim()) wrap.dataset.dirty = "1"; else delete wrap.dataset.dirty; };
  box.addEventListener("input", () => { st.q = box.value; st.detail = ""; mark(); if (st.tab === "saved") st.tab = "top"; paint(); });
  wrap.querySelector(".nws-search").addEventListener("submit", (e) => e.preventDefault());

  // On return or reconnect: only past the floor, or after a failed load.
  const onBack = () => {
    if (!wrap.isConnected) {
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("online", onBack);
      return;
    }
    if (document.visibilityState === "visible" && !st.busy && (st.error || !isFresh(stored().at, FRESH_MS))) load();
  };
  document.addEventListener("visibilitychange", onBack);
  window.addEventListener("online", onBack);

  paint();
  prefsReady = loadSaved();
  indexReady = loadIndex();
  return load();
}
