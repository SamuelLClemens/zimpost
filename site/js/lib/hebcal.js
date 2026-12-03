// Jewish and Israeli days and the weekly Torah portion, from /api/holidays (Hebcal). One request per
// Gregorian year and schedule (Israel or diaspora); the answer is kept on the device for 30 days, so
// the card works offline and asks rarely. Data by Hebcal.com (shown with credit in the card).
import { api } from "./api.js";
import * as store from "./store.js";

const KEY = "hebcal";
const TTL = 30 * 86400000;

const read = () => { const c = store.get(KEY); return c && typeof c === "object" ? c : {}; };

function shortOf(i) {
  if (i.category === "parashat") return i.title.replace(/^Parashat /, "");
  if (i.category === "roshchodesh") return i.title.replace(/^Rosh Chodesh /, "RC ");
  return i.title.replace(/^Chanukah: /, "Chanukah ").replace(/ Candles?$/, "").replace(/^Chanukah (\d+)(st|nd|rd|th) Day$/, "Chanukah day $1");
}

// Raw items to { "YYYY-MM-DD": [entry] }. set: jewish, israel (modern national days) or parsha.
export function toDays(items) {
  const out = {};
  for (const i of items || []) {
    const set = i.category === "parashat" ? "parsha" : i.subcat === "modern" ? "israel" : "jewish";
    const entry = { text: i.title, short: shortOf(i), hebrew: i.hebrew, set, yomtov: i.yomtov, minor: i.category === "roshchodesh" || i.subcat === "minor" };
    (out[i.date] = out[i.date] || []).push(entry);
  }
  return out;
}

export function cached(year, il) {
  const hit = read()[`${year}|${il ? 1 : 0}`];
  return hit ? { days: toDays(hit.items), fresh: Date.now() - hit.at < TTL } : null;
}

// Fetches when missing or older than 30 days. Resolves to { days } or throws an Error with .code.
export async function load(year, il) {
  const have = cached(year, il);
  if (have && have.fresh) return have;
  try {
    const data = await api("holidays", { year, il });
    const all = read();
    all[`${year}|${il ? 1 : 0}`] = { at: Date.now(), items: data.items };
    store.set(KEY, all);
    return { days: toDays(data.items), fresh: true };
  } catch (err) {
    if (have) return have; // stale data beats none
    throw err;
  }
}
