// News card (slice 9, docs/news-design.md). Stories from the catalogue feeds through /api/news, and
// recent headlines about each of the owner's places through /api/places (one request at a time,
// GDELT allows one every 5 seconds). The headline is the outlet's own words, the summary is about
// 200 characters, the link goes out, there are no logos and no publisher photos. Stories are kept on
// this device so the card opens at once and works offline. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import { DEFAULT_FEEDS, OUTLETS, byId } from "../lib/news-sources.js";
import { parse, merge, ago } from "../lib/news-feed.js";
import { openLabel, clock } from "../lib/news-label.js";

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
const PER_FEED = 3;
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
  const wanted = (Array.isArray(ctx.config.feeds) ? ctx.config.feeds : DEFAULT_FEEDS).filter((id) => byId(id)).slice(0, 12);
  const feedCache = { ...(ctx.device.get("feeds") || {}) };
  const placeCache = { ...(ctx.device.get("placeStories") || {}) };
  const placeErr = {};
  let status = "";
  let problem = null;
  let busy = false;
  let placeBusy = false;
  host.innerHTML = '<div class="nw"></div>';
  const root = host.firstChild;
  const lastAt = () => Math.max(0, ...wanted.map((id) => (feedCache[id] ? feedCache[id].at : 0)));

  function stories() {
    return merge(wanted.map((id) => (feedCache[id] ? feedCache[id].items : [])), PER_FEED, 18);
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
    return `<section class="nw-place"><h3 class="nw-place-name">${esc(p.name)}</h3>${body}</section>`;
  }

  function paint() {
    const list = stories();
    const places = ctx.places();
    ctx.summary(list[0] ? list[0].title : problem ? "Needs attention" : "Loading");
    const calm = problem && !list.length
      ? `<div class="nw-calm"><p class="nw-note">${esc(problem.text)}</p>${NEEDS_SETTINGS.has(problem.code) ? '<a class="btn" href="#/settings">Open Settings</a>' : ""}</div>`
      : "";
    const line = status || (problem ? problem.text : lastAt() ? `Updated ${clock(lastAt())}` : busy ? "Loading..." : "");
    root.innerHTML = `
      <div class="nw-bar">
        <p class="nw-status" role="status">${list.length || !problem ? esc(line) : ""}</p>
        <button class="btn-quiet nw-refresh" type="button" data-act="refresh"${busy ? " disabled" : ""}>Refresh</button>
      </div>
      ${calm}
      ${list.length ? `<ol class="nw-list">${list.map(storyHtml).join("")}</ol>` : ""}
      ${places.length && !calm ? `<div class="nw-places"><h3 class="nw-sub">Near you</h3>${places.map(placeHtml).join("")}</div>` : ""}
      ${list.length ? '<p class="nw-end">Done for today. That is every story from your sources for now.</p>' : ""}
      <p class="nw-fine">Headlines belong to the outlets; tap one to read it on their site.${places.length ? " Your place names go to GDELT through Zimpost's server to find stories." : ""}</p>`;
  }

  function save() {
    ctx.device.set("feeds", feedCache);
    ctx.device.set("placeStories", placeCache);
  }

  async function refresh() {
    if (busy) return;
    busy = true;
    paint();
    try {
      const res = await ctx.api("news", { feeds: wanted });
      let failed = 0;
      for (const f of res.feeds || []) {
        const feed = byId(f.id);
        const got = f.status === "ok" && feed ? parse(f.xml, feed) : null;
        if (!got || got.error) { failed++; continue; }
        feedCache[f.id] = { at: f.fetchedAt || Date.now(), items: got.items.slice(0, 40).sort((a, b) => b.time - a.time).slice(0, PER_FEED) };
      }
      problem = null;
      status = failed ? `${failed} of ${wanted.length} sources did not answer.` : "";
      save();
    } catch (err) {
      const code = err && err.code ? err.code : "server";
      problem = { code, text: ERRORS[code] || "The news did not load. Try again in a moment." };
      status = stories().length ? `Showing stories from ${clock(lastAt())}.` : "";
    }
    busy = false;
    if (!root.isConnected) return;
    paint();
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
  }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.feed) {
      const feed = byId(b.dataset.feed);
      if (feed) openLabel(host, feed, feedCache[feed.id] ? feedCache[feed.id].at : 0);
    } else if (b.dataset.act === "refresh") {
      refresh();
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

  paint();
  if (Date.now() - lastAt() > FRESH_MS) await refresh(); else loadPlaces();
}
