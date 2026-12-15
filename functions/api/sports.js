// POST /api/sports: last results and the next fixture for the Sports card (slice E1). Source:
// TheSportsDB v1 free tier (docs/sports-source.md, checked 2026-12-04). Scores are NOT live: only
// "Final" and "Scheduled" are reported. The free tier returns few rows, so results come from the
// last round of a league (or, for leagues without rounds, the last two days). Free limit is 30 calls
// a minute for every user of one key, so every upstream call is edge cached (results 10 minutes,
// fixtures 1 hour). The key is the optional Pages secret SPORTS_KEY (the public test key is used
// when it is absent). League ids come in the POST body only; cache keys hold a SHA-256 of the id.
// Badges and artwork are never passed on (licence flag unknown). Nothing is logged.
// Body: { leagues: ["4328", ...] }. At most 4 leagues.
import { guard, json } from "../_lib/guard.js";
import { fetchText, digest, edgeCache } from "../_lib/upstream.js";

export const HOST = "www.thesportsdb.com";
export const MAX_LEAGUES = 4;
export const RESULT_TTL_S = 10 * 60;
export const FIXTURE_TTL_S = 60 * 60;
export const TEST_KEY = "123";
const LEAGUE = /^[0-9]{1,8}$/;
const SEASON = /^[0-9]{4}(-[0-9]{4})?$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const allowed = (url) => url.hostname === HOST;

export function validLeagues(list) {
  if (!Array.isArray(list) || list.length < 1 || list.length > MAX_LEAGUES) return null;
  const out = [];
  for (const raw of list) {
    const s = typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
    if (!LEAGUE.test(s)) return null;
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

const text = (v, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const score = (v) => (typeof v === "string" && /^\d{1,3}$/.test(v) ? Number(v) : typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1000 ? v : null);

// One event in the card's own shape. Only text fields; no badge or image field is copied.
export function cleanEvent(e) {
  if (!e || typeof e !== "object") return null;
  const home = text(e.strHomeTeam);
  const away = text(e.strAwayTeam);
  if (!home || !away) return null;
  const hs = score(e.intHomeScore);
  const as = score(e.intAwayScore);
  const final = hs !== null && as !== null;
  const stamp = text(e.strTimestamp, 25);
  const day = text(e.dateEvent, 10);
  return {
    home, away,
    homeScore: final ? hs : null,
    awayScore: final ? as : null,
    status: final ? "Final" : "Scheduled",
    start: stamp && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(stamp) ? stamp.slice(0, 16) + "Z" : null,
    day: day && DAY.test(day) ? day : null,
  };
}

function events(raw, key) {
  const list = raw && Array.isArray(raw[key]) ? raw[key] : [];
  return list.map(cleanEvent).filter(Boolean).slice(0, 20);
}

async function pull(cache, kind, ident, ttlS, path, key, pick) {
  const id = `https://zimpost-cache.invalid/sports/v1/${kind}/${await digest(ident)}`;
  const hit = await cache.get(id, ttlS * 1000);
  if (hit) return { value: hit.value };
  const res = await fetchText(`https://${HOST}/api/v1/json/${encodeURIComponent(key)}/${path}`, allowed, { accept: "application/json", max: 256 * 1024 });
  if (res.error) return { error: "fetch_failed" };
  if (res.status === 429) return { error: "rate_limited" };
  if (res.status === 401 || res.status === 403) return { error: "source_refused" };
  if (res.status !== 200) return { error: "fetch_failed" };
  let value;
  try { value = pick(JSON.parse(res.text)); } catch (err) { return { error: "fetch_failed" }; }
  await cache.put(id, { value, fetchedAt: Date.now() }, ttlS);
  return { value };
}

const rawPast = (j) => {
  const e = j && Array.isArray(j.events) ? j.events[0] : null;
  if (!e) return null;
  return { round: /^\d{1,3}$/.test(String(e.intRound)) ? Number(e.intRound) : 0, season: SEASON.test(String(e.strSeason)) ? String(e.strSeason) : "", league: text(e.strLeague), sport: text(e.strSport, 40), event: cleanEvent(e) };
};

export function dayBefore(now, n) {
  return new Date(now - n * 86400000).toISOString().slice(0, 10);
}

async function oneLeague(cache, league, key, now) {
  const past = await pull(cache, "p", league, RESULT_TTL_S, `eventspastleague.php?id=${league}`, key, rawPast);
  if (past.error) return { league, error: past.error };
  const info = past.value;
  const next = await pull(cache, "n", league, FIXTURE_TTL_S, `eventsnextleague.php?id=${league}`, key, (j) => events(j, "events").slice(0, 3));
  const fixtures = next.value || [];
  if (!info) return { league, name: null, results: [], fixtures };
  let results = [];
  let label = "Latest result";
  if (info.round > 0 && info.season) {
    const r = await pull(cache, "r", `${league}/${info.season}/${info.round}`, RESULT_TTL_S,
      `eventsround.php?id=${league}&r=${info.round}&s=${encodeURIComponent(info.season)}`, key, (j) => events(j, "events"));
    results = r.value || [];
    label = `Round ${info.round}`;
  } else {
    for (const n of [1, 2]) {
      const day = dayBefore(now, n);
      const d = await pull(cache, "d", `${league}/${day}`, RESULT_TTL_S, `eventsday.php?d=${day}&l=${league}`, key, (j) => events(j, "events"));
      results = results.concat(d.value || []);
    }
    label = "Last two days";
  }
  if (!results.length && info.event) results = [info.event];
  results = results.filter((e) => e.status === "Final");
  return { league, name: info.league, sport: info.sport, label, results, fixtures };
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const leagues = validLeagues(gate.body.leagues);
  if (!leagues) return json({ error: "bad_request" }, 400);
  const key = env.SPORTS_KEY || TEST_KEY;
  const cache = edgeCache();
  const now = Date.now();
  const items = [];
  for (const league of leagues) {
    const item = await oneLeague(cache, league, key, now);
    if (item.error === "rate_limited" || item.error === "source_refused") return json({ error: item.error }, 502);
    items.push(item);
  }
  return json({ provider: "TheSportsDB", delayed: true, fetchedAt: now, items });
}
