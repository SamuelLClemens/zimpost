// News card (slice 9, docs/news-design.md). Stories from the catalogue feeds through /api/news, and
// recent headlines about each of the owner's places through /api/places (one request at a time,
// GDELT allows one every 5 seconds). The headline is the outlet's own words, the summary is about
// 200 characters, the link goes out, there are no logos and no publisher photos. Stories are kept on
// this device so the card opens at once and works offline. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import { DEFAULT_FEEDS, OUTLETS, FEEDS, byId } from "../lib/news-sources.js";
import { search, facets } from "../lib/news-search.js";
import { safePicture } from "../lib/daily.js";
import { parse, ago } from "../lib/news-feed.js";
import { openLabel, clock } from "../lib/news-label.js";
import { group } from "../lib/news-group.js";
import * as rank from "../lib/news-rank.js";
import { groupHtml, tipHtml, whyHtml, manageHtml, openSheet } from "../lib/news-ui.js";

export const manifest = {
  id: "news",
  title: "News",
  icon: "news",
  group: "world",
  sizes: ["compact", "full"],
  defaults: { size: "full", collapsed: false, config: { feeds: DEFAULT_FEEDS } },
  configFields: [],
  needs: ["places"],
  data: "doc",
  refresh: { visible: true, minutes: 15 },
  sharing: "private",
};

const FRESH_MS = 15 * 60 * 1000;
const AMOUNT = 20;
const KEEP_PER_FEED = 40;
const KEEP_DAYS = 14;
const MAX_FEEDS = 24;
const CHUNK = 12;
const PLACE_ROWS = 5;
const PLACE_GAP_MS = 5500;
const ERRORS = {
  no_key: "Add the app key in Settings to read the news.",
  unauthorized: "The app key was not accepted. Check it in Settings.",
  offline: "You are offline. The news comes back when the phone does.",
  busy: "The news service is busy. Try again in a minute.",
};
const NEEDS_SETTINGS = new Set(["no_key", "unauthorized"]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hostOutlet = (host) => {
  const o = Object.values(OUTLETS).find((x) => x.domains.some((d) => host === d || host.endsWith(`.${d}`)));
  return o ? o.outlet : host.replace(/^www\./, "");
};

export async function render(host, ctx) {
  let wanted = (Array.isArray(ctx.config.feeds) ? ctx.config.feeds : DEFAULT_FEEDS).filter((id) => byId(id)).slice(0, MAX_FEEDS);
  const q = { text: "", place: "", outlet: "", topic: "", days: 14 };
  const feedCache = { ...(ctx.device.get("feeds") || {}) };
  const placeCache = { ...(ctx.device.get("placeStories") || {}) };
  const placeErr = {};
  const picCache = {};
  const live = { key: "", articles: [], busy: false, error: "" };
  let prefs = rank.emptyPrefs();
  const fb = {};
  const titles = { ...(ctx.device.get("titles") || {}) };
  const updated = { ...(ctx.device.get("updated") || {}) };
  let status = "";
  let problem = null;
  let busy = false;
  let placeBusy = false;
  host.innerHTML = '<div class="nw"><div class="nw-find"></div><div class="nw-main"></div></div>';
  const nw = host.firstChild;
  const find = nw.querySelector(".nw-find");
  const root = nw.querySelector(".nw-main");
  const lastAt = () => Math.max(0, ...wanted.map((id) => (feedCache[id] ? feedCache[id].at : 0)));

  const searching = () => Boolean(q.text.trim() || q.place || q.outlet || q.topic);
  const outletOf = (s) => { const f = byId(s.feed); return f ? f.key : s.feed; };
  const everything = () => wanted.flatMap((id) => (feedCache[id] ? feedCache[id].items : [])).filter((s) => !prefs.hidden.includes(outletOf(s)));
  const rctx = () => ({ now: Date.now(), places: ctx.places().map((p) => p.name) });

  // Grouped and ranked: about 20 groups, then "done for today" (docs/news-design.md 3).
  function groups() {
    const c = rctx();
    return rank.rank(group(everything(), { places: c.places, weight: (k) => rank.weightOf(prefs, k) }), prefs, c).slice(0, AMOUNT);
  }
  function stories() {
    if (searching()) return search(everything(), { ...q, q: q.text }).slice(0, 60);
    return groups().map((g) => g.lead);
  }
  const savePrefs = () => ctx.piece.update((d) => ({ ...(d || {}), prefs })).catch(() => {});
  const loadPrefs = async () => {
    try { const d = await ctx.piece.read(); prefs = rank.normalise(d && d.prefs); } catch (err) { prefs = rank.emptyPrefs(); }
    if (root.isConnected) paint();
  };

  // The search box and filters stay in place while the stories below repaint, so typing keeps its focus.
  function findHtml() {
    const fx = facets(wanted);
    const opt = (v, cur, label) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(label)}</option>`;
    const places = ctx.places();
    return `<form class="nw-search" role="search" autocomplete="off">
      <label class="nw-sr" for="nw-q">Search the news</label>
      <input id="nw-q" type="search" placeholder="Search by subject or place" maxlength="80" value="${esc(q.text)}">
      <details class="nw-filters"${q.place || q.outlet || q.topic || q.days !== 14 ? " open" : ""}><summary>Filters and sources</summary>
        <div class="nw-sel"><label for="nw-place">Place</label><select id="nw-place" data-f="place">${opt("", q.place, "Any place")}${places.map((p) => opt(p.name, q.place, p.name)).join("")}</select></div>
        <div class="nw-sel"><label for="nw-topic">Topic</label><select id="nw-topic" data-f="topic">${opt("", q.topic, "Any topic")}${fx.topics.map((t) => opt(t, q.topic, t)).join("")}</select></div>
        <div class="nw-sel"><label for="nw-outlet">Outlet</label><select id="nw-outlet" data-f="outlet">${opt("", q.outlet, "Any outlet")}${fx.outlets.map((o) => opt(o.key, q.outlet, o.name)).join("")}</select></div>
        <div class="nw-sel"><label for="nw-days">Age</label><select id="nw-days" data-f="days">${[[1, "Today"], [3, "3 days"], [14, "14 days"]].map(([v, l]) => opt(String(v), String(q.days), l)).join("")}</select></div>
        <h4 class="nw-sub">Sources (up to ${MAX_FEEDS})</h4>
        <div class="nw-srcs">${Object.entries(OUTLETS).map(([key, o]) => `<fieldset class="nw-src"><legend>${esc(o.outlet)}</legend>${FEEDS.filter((f) => f.key === key).map((f) => `<label class="nw-pick"><input type="checkbox" data-src="${esc(f.id)}"${wanted.includes(f.id) ? " checked" : ""}> <span>${esc(f.topic)}</span></label>`).join("")}</fieldset>`).join("")}</div>
      </details></form>`;
  }

  function storyHtml(s) {
    const f = byId(s.feed);
    return `<li class="nw-story">
      <p class="nw-meta"><button class="nw-outlet" type="button" data-feed="${esc(s.feed)}" aria-label="About ${esc(f.outlet)}">${esc(f.outlet)}</button>${s.time ? `<span class="nw-time">${esc(ago(s.time))}</span>` : ""}</p>
      <h3 class="nw-title"><a href="${esc(s.link)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></h3>
      ${s.summary ? `<p class="nw-sum">${esc(s.summary)}</p>` : ""}
    </li>`;
  }

  function placeHtml(p) {
    const c = placeCache[p.id];
    const err = placeErr[p.id];
    let body;
    if (c && c.articles.length) {
      body = `<ol class="nw-list">${c.articles.slice(0, PLACE_ROWS).map((a) => `<li class="nw-story nw-story-small">
        <p class="nw-meta">${esc(hostOutlet(a.host))}${a.seen ? `<span class="nw-time">${esc(ago(Date.parse(a.seen)))}</span>` : ""}</p>
        <h4 class="nw-title"><a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.title)}</a></h4></li>`).join("")}</ol>`;
    } else if (err) {
      body = `<p class="nw-note">${esc(ERRORS[err] || "Stories for this place did not load.")} <button class="btn-quiet nw-retry" type="button" data-act="places">Try again</button></p>`;
    } else if (c) {
      body = '<p class="nw-note">No stories found for this place in the last 3 days.</p>';
    } else {
      body = '<p class="nw-note">Looking for stories...</p>';
    }
    const pic = picCache[p.id] ? safePicture(picCache[p.id]) : null;
    const credit = pic ? [pic.artist, pic.licence].filter(Boolean).join(", ") : "";
    const fig = pic ? `<figure class="nw-pic"><img src="${pic.image}" alt="${esc(`A photo of ${p.name}`)}"><figcaption>${esc(credit)}${pic.page ? ` · <a href="${esc(pic.page)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>` : ""}</figcaption></figure>` : "";
    return `<section class="nw-place"><h3 class="nw-place-name">${esc(p.name)}</h3>${fig}${body}</section>`;
  }

  const liveKey = () => JSON.stringify([q.text.trim().toLowerCase(), q.place, q.days]);
  function liveHtml() {
    const here = live.key === liveKey();
    let out = "";
    if (here && live.articles.length) {
      out = `<h3 class="nw-sub">From the wider news</h3><ol class="nw-list">${live.articles.map((a) => `<li class="nw-story nw-story-small">
        <p class="nw-meta">${esc(hostOutlet(a.host))}${a.seen ? `<span class="nw-time">${esc(ago(Date.parse(a.seen)))}</span>` : ""}</p>
        <h4 class="nw-title"><a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.title)}</a></h4></li>`).join("")}</ol>`;
    } else if (here && live.error) {
      out = `<p class="nw-note">${esc(live.error)}</p>`;
    } else if (here && !live.busy) {
      out = '<p class="nw-note">The wider news has nothing on this either.</p>';
    }
    const words = q.text.trim().length > 0 || q.place;
    return `<div class="nw-live"><button class="btn-quiet" type="button" data-act="live"${live.busy || !words ? " disabled" : ""}>${live.busy ? "Searching..." : "Search all news"}</button>
      <p class="nw-fine">Your search words go to GDELT through Zimpost's server to find more stories, from the same outlets as your sources.</p>${out}</div>`;
  }

  async function liveSearch() {
    if (live.busy) return;
    const key = liveKey();
    live.busy = true; live.key = key; live.articles = []; live.error = "";
    paint();
    try {
      const body = { days: Math.min(14, Math.max(1, q.days || 7)) };
      if (q.text.trim()) body.q = q.text.trim();
      if (q.place) body.place = q.place;
      const r = await ctx.api("search", body);
      live.articles = Array.isArray(r.articles) ? r.articles : [];
    } catch (err) {
      const code = err && err.code ? err.code : "server";
      live.error = ERRORS[code] || (code === "bad_request" ? "Use at least one word of three letters or more." : "The wider search did not load. Try again in a moment.");
    }
    live.busy = false;
    if (root.isConnected) paint();
  }

  function paint() {
    const gl = searching() ? null : groups();
    const list = gl ? gl.map((g) => g.lead) : stories();
    const places = ctx.places();
    ctx.summary(list[0] ? list[0].title : problem ? "Needs attention" : "Loading");
    const calm = problem && !list.length
      ? `<div class="nw-calm"><p class="nw-note">${esc(problem.text)}</p>${NEEDS_SETTINGS.has(problem.code) ? '<a class="btn" href="#/settings">Open Settings</a>' : ""}</div>`
      : "";
    const line = status || (problem ? problem.text : lastAt() ? `Updated ${clock(lastAt())}` : busy ? "Loading..." : "");
    root.innerHTML = `
      <div class="nw-bar">
        <p class="nw-status" role="status">${list.length || !problem ? esc(line) : ""}</p>
        <button class="btn-quiet nw-manage" type="button" data-act="manage">Manage</button>
        <button class="btn-quiet nw-refresh" type="button" data-act="refresh"${busy ? " disabled" : ""}>Refresh</button>
      </div>
      ${calm}
      ${searching() ? liveHtml() : ""}
      ${searching() ? `<p class="nw-count" role="status">${list.length ? `${list.length} stories found${list.length === 60 ? " (first 60)" : ""}.` : "Nothing found. Try fewer words, another place or a longer age."}</p>` : ""}
      ${list.length ? `<ol class="nw-list">${gl ? gl.map((g) => groupHtml(g, ago, updated, { more: fb[g.lead.link] === "more", less: fb[g.lead.link] === "less" })).join("") : list.map(storyHtml).join("")}</ol>` : ""}
      ${places.length && !calm && !searching() ? `<div class="nw-places"><h3 class="nw-sub">Near you</h3>${places.map(placeHtml).join("")}</div>` : ""}
      ${list.length && !searching() ? '<p class="nw-end">Done for today. That is every story from your sources for now.</p>' : ""}
      <p class="nw-fine">Headlines belong to the outlets; tap one to read it on their site.${places.length ? " Your place names go to GDELT, and to Wikimedia for a photo, through Zimpost's server." : ""}</p>`;
  }

  function save() {
    ctx.device.set("feeds", feedCache);
    ctx.device.set("placeStories", placeCache);
    // Remember each headline so a changed one can be labelled "Updated"; only links still in the cache are kept.
    const live2 = new Set(everything().map((s) => s.link));
    for (const k of Object.keys(titles)) if (!live2.has(k)) delete titles[k];
    for (const k of Object.keys(updated)) if (!live2.has(k)) delete updated[k];
    ctx.device.set("titles", titles);
    ctx.device.set("updated", updated);
  }

  let again = false;
  async function refresh(force) {
    if (busy) { again = true; return; }
    const todo = force ? wanted : wanted.filter((id) => !feedCache[id] || Date.now() - feedCache[id].at > FRESH_MS);
    if (!todo.length) return;
    busy = true;
    paint();
    try {
      const feedsBack = [];
      for (let i = 0; i < todo.length; i += CHUNK) {
        const res = await ctx.api("news", { feeds: todo.slice(i, i + CHUNK) });
        feedsBack.push(...(res.feeds || []));
      }
      let failed = 0;
      for (const f of feedsBack) {
        const feed = byId(f.id);
        const got = f.status === "ok" && feed ? parse(f.xml, feed) : null;
        if (!got || got.error) { failed++; continue; }
        feedCache[f.id] = { at: f.fetchedAt || Date.now(), items: got.items.filter((i) => !i.time || Date.now() - i.time < KEEP_DAYS * 86400000).sort((a, b) => b.time - a.time).slice(0, KEEP_PER_FEED) };
        for (const i of feedCache[f.id].items) {
          const before = titles[i.link];
          if (before && before.t !== i.title) updated[i.link] = { old: before.t, at: Date.now() };
          if (!before || before.t !== i.title) titles[i.link] = { t: i.title, at: before ? before.at : Date.now() };
        }
      }
      problem = null;
      status = failed ? `${failed} of ${todo.length} sources did not answer.` : "";
      save();
    } catch (err) {
      const code = err && err.code ? err.code : "server";
      problem = { code, text: ERRORS[code] || "The news did not load. Try again in a moment." };
      status = stories().length ? `Showing stories from ${clock(lastAt())}.` : "";
    }
    busy = false;
    if (!root.isConnected) return;
    paint();
    if (again) { again = false; refresh(); return; }
    if (!problem) loadPlaces();
  }

  // One place at a time, 5.5 seconds apart, only for places with no fresh stories on this device.
  async function loadPlaces() {
    if (placeBusy) return;
    placeBusy = true;
    let asked = false;
    for (const p of ctx.places()) {
      const c = placeCache[p.id];
      if (c && Date.now() - c.at < FRESH_MS) continue;
      if (asked) await wait(PLACE_GAP_MS);
      if (!root.isConnected) break;
      asked = true;
      try {
        const r = await ctx.api("places", { place: p.name, days: 3 });
        placeCache[p.id] = { at: Date.now(), articles: Array.isArray(r.articles) ? r.articles : [] };
        delete placeErr[p.id];
      } catch (err) {
        placeErr[p.id] = err && err.code ? err.code : "server";
        if (NEEDS_SETTINGS.has(placeErr[p.id]) || placeErr[p.id] === "offline") { paint(); break; }
      }
      save();
      if (root.isConnected) paint();
    }
    placeBusy = false;
    loadPics();
  }

  // One Commons photo per place, one request at a time, kept for this visit only (not stored).
  let picBusy = false;
  async function loadPics() {
    if (picBusy) return;
    picBusy = true;
    for (const p of ctx.places()) {
      if (picCache[p.id] !== undefined || !root.isConnected) continue;
      try {
        const r = await ctx.api("placepic", { place: p.name });
        picCache[p.id] = r && r.picture ? r.picture : null;
      } catch (err) {
        picCache[p.id] = null;
        if (err && (err.code === "no_key" || err.code === "unauthorized" || err.code === "offline")) break;
      }
      if (root.isConnected) paint();
    }
    picBusy = false;
  }

  // Buttons inside the Why and Manage sheets.
  function sheetAct(b, dlg, done) {
    const a = b.dataset.act;
    const c = { now: Date.now(), places: ctx.places().map((p) => p.name) };
    if (a === "hide") { prefs = rank.hide(prefs, b.dataset.outlet); savePrefs(); done(); paint(); return; }
    if (a === "less-sheet") {
      const g = group(everything(), { places: c.places }).find((x) => x.lead.link === b.dataset.link);
      if (g) { prefs = rank.feedback(prefs, g, -1, c); fb[b.dataset.link] = "less"; savePrefs(); }
      done(); paint(); return;
    }
    if (a === "manage") { openSheet(host, "What Zimpost has learned", manageHtml(prefs), sheetAct); return; }
    if (a === "reset-one") prefs = rank.reset(prefs, b.dataset.bucket, b.dataset.key);
    else if (a === "reset-all") { prefs = rank.reset(prefs); for (const k of Object.keys(fb)) delete fb[k]; } else if (a === "unhide") prefs = rank.unhide(prefs, b.dataset.outlet);
    else return;
    savePrefs();
    openSheet(host, "What Zimpost has learned", manageHtml(prefs), sheetAct);
    paint();
  }

  function paintFind() { find.innerHTML = findHtml(); }
  find.addEventListener("input", (e) => {
    if (e.target.id !== "nw-q") return;
    q.text = e.target.value;
    paint();
  });
  find.addEventListener("submit", (e) => e.preventDefault());
  find.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.f) {
      q[t.dataset.f] = t.dataset.f === "days" ? Number(t.value) : t.value;
      paint();
    } else if (t.dataset.src) {
      const next = t.checked ? [...wanted, t.dataset.src] : wanted.filter((id) => id !== t.dataset.src);
      if (next.length < 1 || next.length > MAX_FEEDS) { t.checked = !t.checked; return; }
      wanted = next;
      ctx.setConfig({ feeds: wanted });
      if (q.topic && !facets(wanted).topics.includes(q.topic)) q.topic = "";
      if (q.outlet && !facets(wanted).outlets.some((o) => o.key === q.outlet)) q.outlet = "";
      paint();
      refresh();
      const keep = find.querySelector("details");
      const open = keep && keep.open;
      paintFind();
      if (open) find.querySelector("details").open = true;
    }
  });

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const sheetCtx = () => ({ now: Date.now(), places: ctx.places().map((p) => p.name) });
    const find2 = (link) => groups().find((g) => g.lead.link === link) || group(everything(), { places: sheetCtx().places }).find((g) => g.lead.link === link);
    if (b.dataset.tip) {
      const g = find2(b.dataset.link);
      if (g) openSheet(host, "What this label means", tipHtml(b.dataset.tip, g, updated));
    } else if (b.dataset.act === "more" || b.dataset.act === "less") {
      const g = find2(b.dataset.link);
      if (!g) return;
      const d = b.dataset.act === "more" ? 1 : -1;
      if (fb[b.dataset.link] === b.dataset.act) { prefs = rank.feedback(prefs, g, -d, sheetCtx()); delete fb[b.dataset.link]; } else {
        if (fb[b.dataset.link]) prefs = rank.feedback(prefs, g, -(d * -1), sheetCtx());
        prefs = rank.feedback(prefs, g, d, sheetCtx());
        fb[b.dataset.link] = b.dataset.act;
      }
      savePrefs();
      status = d > 0 ? "You will see more like this." : "You will see less like this.";
      paint();
    } else if (b.dataset.act === "why") {
      const g = find2(b.dataset.link);
      if (g) openSheet(host, "Why am I seeing this?", whyHtml(g, prefs, sheetCtx()), sheetAct);
    } else if (b.dataset.act === "manage") {
      openSheet(host, "What Zimpost has learned", manageHtml(prefs), sheetAct);
    } else if (b.dataset.feed) {
      const feed = byId(b.dataset.feed);
      if (feed) openLabel(host, feed, feedCache[feed.id] ? feedCache[feed.id].at : 0);
    } else if (b.dataset.act === "live") {
      liveSearch();
    } else if (b.dataset.act === "refresh") {
      refresh(true);
    } else if (b.dataset.act === "places") {
      for (const k of Object.keys(placeErr)) { delete placeErr[k]; delete placeCache[k]; }
      loadPlaces();
    }
  });
  const onShow = () => {
    if (!root.isConnected) { document.removeEventListener("visibilitychange", onShow); return; }
    if (document.visibilityState === "visible" && Date.now() - lastAt() > FRESH_MS) refresh();
  };
  document.addEventListener("visibilitychange", onShow);

  paintFind();
  paint();
  loadPrefs();
  if (Date.now() - lastAt() > FRESH_MS) await refresh(); else loadPlaces();
}
