// Sports card helpers (slice E1): pure functions, no network, no DOM access. The followed leagues
// live on this phone only (the card's doc piece) and travel to /api/sports in a POST body.
// League ids are TheSportsDB ids, checked on 2026-12-04 with lookupleague.php. Text only: no badges.
export const MAX_LEAGUES = 4;
// The one switch for the team drawings (lib/team-art.js, js/art/). false: nothing of them loads and the card looks as before.
export const TEAM_ART = true;
export const ART_LEAGUES = ["4328", "4391"]; // leagues that have drawings
export const PRESETS = [
  { id: "4328", name: "English Premier League", sport: "Soccer" },
  { id: "4335", name: "Spanish La Liga", sport: "Soccer" },
  { id: "4331", name: "German Bundesliga", sport: "Soccer" },
  { id: "4332", name: "Italian Serie A", sport: "Soccer" },
  { id: "4334", name: "French Ligue 1", sport: "Soccer" },
  { id: "4644", name: "Israeli Premier League", sport: "Soccer" },
  { id: "4480", name: "UEFA Champions League", sport: "Soccer" },
  { id: "4387", name: "NBA", sport: "Basketball" },
  { id: "4391", name: "NFL", sport: "American Football" },
  { id: "4424", name: "MLB", sport: "Baseball" },
  { id: "4380", name: "NHL", sport: "Ice Hockey" },
];

export function emptyDoc() {
  return { schema: 1, leagues: [], last: null };
}

const known = (id) => PRESETS.some((p) => p.id === id);

export function normalise(doc) {
  const d = doc && typeof doc === "object" ? doc : {};
  const leagues = (Array.isArray(d.leagues) ? d.leagues : []).map(String).filter(known).filter((s, i, a) => a.indexOf(s) === i).slice(0, MAX_LEAGUES);
  return { schema: 1, leagues, last: d.last && Array.isArray(d.last.items) ? d.last : null };
}

export function addLeague(doc, id) {
  const d = normalise(doc);
  const s = String(id || "");
  if (!known(s)) return { error: "bad" };
  if (d.leagues.includes(s)) return { error: "dup", doc: d };
  if (d.leagues.length >= MAX_LEAGUES) return { error: "full", doc: d };
  d.leagues.push(s);
  return { doc: d };
}

export function removeLeague(doc, id) {
  const d = normalise(doc);
  d.leagues = d.leagues.filter((s) => s !== id);
  if (d.last) d.last = { ...d.last, items: d.last.items.filter((i) => i.league !== id) };
  return d;
}

export const leagueName = (id) => (PRESETS.find((p) => p.id === id) || { name: "League " + id }).name;

// "Final" rows show the score; others show the kick-off in the viewer's own time zone.
export function scoreText(e) {
  return e.status === "Final" && e.homeScore !== null ? `${e.homeScore} - ${e.awayScore}` : "vs";
}

export function whenText(e) {
  const t = e.start ? Date.parse(e.start) : NaN;
  if (Number.isNaN(t)) return e.day || "";
  return new Date(t).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function asOf(ms) {
  return new Date(ms).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export const isOld = (fetchedAt, now = Date.now()) => fetchedAt > 0 && now - fetchedAt > 24 * 60 * 60 * 1000;

// Short names for narrow rows, made from the source's own name. The full name stays for screen readers.
const CLUB = /^(?:A?FC|CF|SC)\s+|\s+(?:A?FC|CF|SC)$/g;
const TWO_WORDS = /(?:Red Sox|White Sox|Blue Jays|Maple Leafs|Trail Blazers|Red Wings|Blue Jackets|Golden Knights)$/;
const AMERICAN = ["4387", "4391", "4424", "4380"];

export function shortName(name, league) {
  const full = String(name || "").trim();
  if (AMERICAN.includes(league)) {
    const two = full.match(TWO_WORDS);
    return two ? two[0] : full.split(/\s+/).pop();
  }
  return full.replace(CLUB, "").replace(/^Manchester /, "Man ").replace(/ Wanderers$| Hotspur$/, "") || full;
}

// A steady colour for each team, picked from the app's own eight calendar colours by its name. It is not the
// club's colour (the source sends none) and it never carries meaning alone: the name is always beside it.
export const TEAM_COLOURS = 8;
export function teamColour(name) {
  let n = 0;
  for (const ch of String(name || "")) n = (n * 31 + ch.codePointAt(0)) >>> 0;
  return n % TEAM_COLOURS;
}

// The one line the collapsed card shows under its title: the newest final score of the first followed
// league that has one, so the score is visible without opening the card.
export function headlineEvent(leagues, items) {
  const byId = new Map((items || []).map((i) => [i.league, i]));
  for (const id of leagues) {
    const it = byId.get(id);
    const e = it && !it.error && it.results && it.results[0];
    if (e && e.status === "Final") return { league: id, e };
  }
  return null;
}

export function headline(leagues, items, fetchedAt) {
  if (!leagues.length) return "No leagues yet";
  const top = headlineEvent(leagues, items);
  if (top) {
    const more = leagues.length > 1 ? ` +${leagues.length - 1} more` : "";
    return `${shortName(top.e.home, top.league)} ${scoreText(top.e)} ${shortName(top.e.away, top.league)}${more}`;
  }
  return `${leagues.length} league${leagues.length === 1 ? "" : "s"}${fetchedAt ? `, as of ${asOf(fetchedAt)}` : ", no scores yet"}`;
}
