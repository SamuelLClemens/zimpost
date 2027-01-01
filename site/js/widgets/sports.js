// Sports card (slice E1): results of the last round and the next fixtures for up to four leagues the
// owner follows. Source: TheSportsDB free tier through /api/sports (docs/sports-source.md). Scores are
// not live: rows say "Final" or "Scheduled" and the card says so. No badges or logos; the only pictures are our own
// drawings (lib/team-art.js). The followed
// leagues live in this card's doc piece and travel in a POST body. Touches only host and ctx, except that which
// league headings are folded is a per-device choice kept by lib/folds.js, never in the piece.
import { esc } from "../lib/dom.js";
import * as sd from "../lib/sports-data.js";
import * as folds from "../lib/folds.js";
import { t } from "../lib/i18n.js";

export const manifest = {
  id: "sports",
  title: "Sports",
  icon: "sports",
  group: "world",
  sizes: ["compact", "full"],
  defaults: { size: "full", collapsed: true, config: {} },
  configFields: [],
  data: "doc",
  refresh: { visible: true, minutes: 15 },
  sharing: "shareable",
};

export const DISCLAIMER = "Scores may be delayed. Results are final scores only, not live.";
const FRESH_MS = 5 * 60 * 1000;
let seq = 0;

const PROBLEMS = {
  no_key: "Add the app key in Settings to load scores.",
  unauthorized: "The app key was not accepted. Check it in Settings.",
  offline: "No internet. Showing the last scores.",
  rate_limited: "The score source is busy. Try again in a minute.",
  source_refused: "The score source refused the request. Try again later.",
};

export async function render(host, ctx) {
  const uid = `spt-${++seq}`;
  await folds.loadStyle();
  let doc = sd.normalise(await ctx.piece.read());
  let items = doc.last ? doc.last.items : [];
  let fetchedAt = doc.last ? doc.last.fetchedAt : 0;
  let note = "";
  let problem = "";
  let busy = false;
  let art = null;
  // The drawings load only when their league is followed. If they cannot, the colour marks stay.
  const loadArt = async () => {
    if (!sd.TEAM_ART || !doc.leagues.some((id) => sd.ART_LEAGUES.includes(id))) return;
    try {
      const m = art || await import("../lib/team-art.js");
      await m.load(doc.leagues);
      await m.loadStyle();
      art = m;
    } catch (err) { art = null; }
  };
  await loadArt();
  const drawing = (league, name) => (art ? art.art(league, name, sd.teamColour(name)) : "");
  host.innerHTML = '<div class="spt"></div>';
  const root = host.firstChild;
  const full = () => ctx.size !== "compact";

  const save = async (next) => {
    try {
      await ctx.piece.write(next);
      doc = next;
      return true;
    } catch (err) {
      note = "Not saved. Check the phone's storage and try again.";
      return false;
    }
  };

  // Two team lines, home first: the team's drawing or a colour mark, the short name and, when final, the score.
  function eventHtml(e, league) {
    const scored = e.status === "Final" && e.homeScore !== null;
    const team = (cls, name, score, other) => {
      const short = sd.shortName(name, league);
      const shown = short === name ? esc(name) : `<span aria-hidden="true">${esc(short)}</span><span class="lst-sr">${esc(name)}</span>`;
      const won = scored && Number(score) > Number(other) ? " is-won" : "";
      const mark = drawing(league, name) || `<span class="spt-mark spt-c${sd.teamColour(name)}" aria-hidden="true"></span>`;
      return `${mark}<span class="spt-t ${cls}${won}" dir="auto">${shown}</span><span class="spt-sc${won}">${scored ? esc(String(score)) : ""}</span>`;
    };
    return `<li class="spt-ev">${team("spt-home", e.home, e.homeScore, e.awayScore)}${team("spt-away", e.away, e.awayScore, e.homeScore)}<span class="spt-st">${e.status === "Final" ? "Final" : esc(sd.whenText(e))}</span></li>`;
  }

  function leagueHtml(id, it) {
    const x = `<button class="btn-quiet spt-x" type="button" data-act="del" data-id="${esc(id)}" aria-label="Stop following ${esc(sd.leagueName(id))}">Remove</button>`;
    const shut = folds.folded("sports").has(id);
    const head = `<div class="spt-head"><h3 class="spt-lg"><button type="button" class="sec-fold" data-act="lg-fold" data-id="${esc(id)}" aria-expanded="${!shut}">${esc(sd.leagueName(id))}</button></h3>${x}</div>`;
    const box = (body) => `<section class="spt-box lr-sheet">${head}<div${shut ? " hidden" : ""}>${body}</div></section>`;
    if (!it) return box(`<p class="spt-na">${busy ? "Loading" : "No scores yet"}</p>`);
    if (it.error) return box('<p class="spt-na">Could not load this league.</p>');
    const results = (it.results || []).slice(0, full() ? 10 : 3);
    const fixtures = (it.fixtures || []).slice(0, full() ? 3 : 1);
    return box(`
      ${results.length ? `<p class="spt-cap">${esc(it.label || "Results")}</p><ul class="spt-list">${results.map((e) => eventHtml(e, id)).join("")}</ul>` : '<p class="spt-na">No recent results.</p>'}
      ${fixtures.length ? `<p class="spt-cap">Next</p><ul class="spt-list">${fixtures.map((e) => eventHtml(e, id)).join("")}</ul>` : ""}`);
  }

  // A repaint replaces the card body; a fold button that had the focus gets it back.
  function paint() {
    const a = document.activeElement;
    const had = a && root.contains(a) ? { act: a.dataset.act, id: a.dataset.id, all: a.dataset.foldall } : {};
    draw();
    if (had.act !== "lg-fold" && !had.all) return;
    const again = [...root.querySelectorAll("button")].find((b) => (had.all ? b.dataset.foldall === had.all : b.dataset.act === had.act && b.dataset.id === had.id));
    if (again) again.focus({ preventScroll: true });
  }

  function draw() {
    const byId = new Map(items.map((i) => [i.league, i]));
    const free = sd.PRESETS.filter((p) => !doc.leagues.includes(p.id));
    const list = doc.leagues.length ? doc.leagues.map((id) => leagueHtml(id, byId.get(id))).join("") : '<p class="wcard-note">No leagues yet. Pick one below and tap Follow.</p>';
    const add = doc.leagues.length >= sd.MAX_LEAGUES ? `<p class="spt-cap">You can follow up to ${sd.MAX_LEAGUES} leagues.</p>` : `<form class="spt-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">League</label>
      <select id="${uid}">${free.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select>
      <button class="btn" type="submit">Follow</button></form>`;
    root.innerHTML = `${add}${note ? `<p class="hint" role="alert">${esc(note)}</p>` : ""}${problem ? `<p class="hint" role="alert">${esc(problem)}</p>` : ""}${doc.leagues.length ? folds.foldBarHtml(esc(t("home.foldAll")), esc(t("home.openAll"))) : ""}${list}
      <div class="spt-foot"><button class="btn-quiet" type="button" data-act="refresh"${busy ? " disabled" : ""}>${busy ? "Refreshing..." : "Refresh"}</button>
      <p class="spt-info">${DISCLAIMER}${fetchedAt ? `${sd.isOld(fetchedAt) ? " These scores are old." : ""} Source: TheSportsDB, as of ${esc(sd.asOf(fetchedAt))}.` : ""}</p></div>`;
    const top = art && sd.headlineEvent(doc.leagues, items);
    const dress = top ? (node) => art.dress(node, [top.e.home, top.e.away].map((n) => [sd.shortName(n, top.league), drawing(top.league, n)])) : undefined;
    ctx.summary(sd.headline(doc.leagues, items, fetchedAt), false, !doc.leagues.length, undefined, dress);
  }

  async function refresh(force) {
    if (busy || !doc.leagues.length) { paint(); return; }
    if (!force && fetchedAt && Date.now() - fetchedAt < FRESH_MS) { paint(); return; }
    busy = true;
    problem = "";
    paint();
    try {
      const res = await ctx.api("sports", { leagues: doc.leagues });
      const old = new Map(items.map((i) => [i.league, i]));
      items = (Array.isArray(res.items) ? res.items : []).map((i) => (i.error && old.has(i.league) && !old.get(i.league).error ? old.get(i.league) : i));
      fetchedAt = typeof res.fetchedAt === "number" ? res.fetchedAt : Date.now();
      await save({ ...doc, last: { fetchedAt, items } });
    } catch (err) {
      problem = PROBLEMS[err && err.code] || "Could not load scores. Showing the last scores.";
    }
    busy = false;
    paint();
  }

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const sel = root.querySelector("select");
    const res = sd.addLeague(doc, sel ? sel.value : "");
    if (res.error === "bad") { note = "Pick a league from the list."; paint(); return; }
    if (res.error === "dup") { note = "That league is already followed."; paint(); return; }
    if (res.error === "full") { note = `The list holds at most ${sd.MAX_LEAGUES} leagues.`; paint(); return; }
    note = "";
    await save(res.doc);
    await loadArt();
    paint();
    await refresh(true);
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act], button[data-foldall]");
    if (!btn || !root.contains(btn)) return;
    if (btn.dataset.foldall || btn.dataset.act === "lg-fold") {
      const one = btn.dataset.act === "lg-fold";
      folds.setFolded("sports", one ? [btn.dataset.id] : doc.leagues, one ? btn.getAttribute("aria-expanded") === "true" : btn.dataset.foldall === "fold");
      paint();
    } else if (btn.dataset.act === "del") {
      await save(sd.removeLeague(doc, btn.dataset.id));
      items = items.filter((i) => i.league !== btn.dataset.id);
      paint();
    } else if (btn.dataset.act === "refresh") await refresh(true);
  });

  const onVisible = () => {
    if (!root.isConnected) { document.removeEventListener("visibilitychange", onVisible); return; }
    if (document.visibilityState === "visible") refresh(false);
  };
  document.addEventListener("visibilitychange", onVisible);

  paint();
  await refresh(false);
}
