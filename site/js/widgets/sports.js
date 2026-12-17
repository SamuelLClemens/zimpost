// Sports card (slice E1): results of the last round and the next fixtures for up to four leagues the
// owner follows. Source: TheSportsDB free tier through /api/sports (docs/sports-source.md). Scores are
// not live: rows say "Final" or "Scheduled" and the card says so. Text only, no badges. The followed
// leagues live in this card's doc piece and travel in a POST body. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as sd from "../lib/sports-data.js";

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
  let doc = sd.normalise(await ctx.piece.read());
  let items = doc.last ? doc.last.items : [];
  let fetchedAt = doc.last ? doc.last.fetchedAt : 0;
  let note = "";
  let problem = "";
  let busy = false;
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

  function eventHtml(e) {
    return `<li class="spt-ev"><span class="spt-t spt-home">${esc(e.home)}</span><span class="spt-sc">${esc(sd.scoreText(e))}</span><span class="spt-t spt-away">${esc(e.away)}</span><span class="spt-st">${e.status === "Final" ? "Final" : esc(sd.whenText(e))}</span></li>`;
  }

  function leagueHtml(id, it) {
    const x = `<button class="btn-quiet spt-x" type="button" data-act="del" data-id="${esc(id)}" aria-label="Stop following ${esc(sd.leagueName(id))}">Remove</button>`;
    const head = `<div class="spt-head"><h3 class="spt-lg">${esc(sd.leagueName(id))}</h3>${x}</div>`;
    if (!it) return `<section class="spt-box">${head}<p class="spt-na">${busy ? "Loading" : "No scores yet"}</p></section>`;
    if (it.error) return `<section class="spt-box">${head}<p class="spt-na">Could not load this league.</p></section>`;
    const results = (it.results || []).slice(0, full() ? 10 : 3);
    const fixtures = (it.fixtures || []).slice(0, full() ? 3 : 1);
    return `<section class="spt-box">${head}
      ${results.length ? `<p class="spt-cap">${esc(it.label || "Results")}</p><ul class="spt-list">${results.map(eventHtml).join("")}</ul>` : '<p class="spt-na">No recent results.</p>'}
      ${fixtures.length ? `<p class="spt-cap">Next</p><ul class="spt-list">${fixtures.map(eventHtml).join("")}</ul>` : ""}</section>`;
  }

  function paint() {
    const byId = new Map(items.map((i) => [i.league, i]));
    const free = sd.PRESETS.filter((p) => !doc.leagues.includes(p.id));
    const list = doc.leagues.length ? doc.leagues.map((id) => leagueHtml(id, byId.get(id))).join("") : '<p class="wcard-note">No leagues yet. Pick one below and tap Follow.</p>';
    const add = doc.leagues.length >= sd.MAX_LEAGUES ? `<p class="spt-cap">You can follow up to ${sd.MAX_LEAGUES} leagues.</p>` : `<form class="spt-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">League</label>
      <select id="${uid}">${free.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select>
      <button class="btn" type="submit">Follow</button></form>`;
    root.innerHTML = `${add}${note ? `<p class="hint" role="alert">${esc(note)}</p>` : ""}${problem ? `<p class="hint" role="alert">${esc(problem)}</p>` : ""}${list}
      <div class="spt-foot"><button class="btn-quiet" type="button" data-act="refresh"${busy ? " disabled" : ""}>${busy ? "Refreshing..." : "Refresh"}</button>
      <p class="spt-info">${DISCLAIMER}${fetchedAt ? ` Source: TheSportsDB, as of ${esc(sd.asOf(fetchedAt))}.` : ""}</p></div>`;
    ctx.summary(sd.headline(doc.leagues, items, fetchedAt), false, !doc.leagues.length);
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
    paint();
    await refresh(true);
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    if (btn.dataset.act === "del") {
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
