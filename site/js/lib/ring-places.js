// Up to three more places under the ring (RING-3), each with its colour, name, its own time and temperature.
// A weather card's reading is used first; else one forecast call per place, at most every 15 minutes (the server
// allows 60 calls a minute for everything together). Old or offline readings say how old they are.
import * as places from "./places.js";
import * as units from "./units.js";
import * as cache from "./place-cache.js";
import { t, d } from "./i18n.js";
import { esc } from "./dom.js";
import { weatherKey, fetchForecast, asOfNow, freshMs } from "./weather.js";
import { makeFmt } from "./wx-ui.js";
import { wall, zoneOk } from "./places-time.js";
import { isFresh } from "./fresh.js";
import { weatherPid, readingOf, clockWords, duration } from "./day-source.js";

export const MAX = 3;
const COLOURS = ["teal", "purple", "pink"];
const finite = (x) => typeof x === "number" && Number.isFinite(x);

// The places of the rows: the list without the ring's own town.
export const others = (all, ringPlace) => (ringPlace
  ? all.filter((p) => p && p.id !== ringPlace.id && finite(p.lat) && finite(p.lon)).slice(0, MAX)
  : []);

// What one row says. min is null without a zone the browser knows: the phone's own time would be wrong there.
export function rowOf(place, entry, nowMs, online, today) {
  const there = zoneOk(entry?.zone) ? wall(nowMs, entry.zone) : null;
  const temp = finite(entry?.temp) ? entry.temp : null;
  const age = temp === null ? null : Math.max(0, Math.floor((nowMs - entry.at) / 60000));
  return {
    name: String(place.name || ""), min: there ? there.min : null, date: there ? there.date : null,
    other: Boolean(there) && there.date !== today, temp, age: age !== null && (!online || age >= 60) ? age : null,
  };
}

const entryOf = (key, rec) => ({ key, temp: asOfNow(rec)?.current?.temp ?? null, zone: rec.timezone || "", at: rec.fetchedAt });

// { draw(el, nowMs, today), none(el) } for the ring drawn over `ringPlace`. `changed` asks for a new drawing.
export function mountPlaces(ringPlace, changed) {
  const list = others(places.list(), ringPlace);
  const ids = list.map((p) => p.id);
  const held = new Map(); // id -> the reading shown
  const tried = new Map(); // id -> when it was last asked
  let shownAs = null;
  cache.prune(places.list().map((p) => p.id));

  const load = async (place) => {
    const key = weatherKey(place);
    const pid = weatherPid(place);
    const stored = pid ? await readingOf(pid) : null;
    const card = stored && stored.key === key && stored.rec ? stored.rec : null;
    let entry = card ? entryOf(key, card) : null;
    if (!(entry && entry.zone && isFresh(entry.at, freshMs())) && navigator.onLine !== false) {
      try { entry = entryOf(key, await fetchForecast(place, false)); } catch (err) { /* the older reading stays, with its age */ }
    }
    const old = held.get(place.id);
    if (!entry || (old && old.at > entry.at)) return;
    held.set(place.id, entry);
    cache.write(place.id, entry, places.list().map((p) => p.id));
    changed();
  };
  for (const p of list) {
    const kept = cache.read(p.id);
    if (kept && kept.key === weatherKey(p)) held.set(p.id, kept);
  }

  const none = (el) => { el.hidden = true; if (shownAs !== null) { shownAs = null; el.replaceChildren(); } };
  const draw = (el, nowMs, today) => {
    if (!ids.length) { none(el); return; }
    const online = navigator.onLine !== false;
    for (const p of list) {
      const entry = held.get(p.id);
      if (entry && entry.zone && isFresh(entry.at, freshMs(), nowMs)) continue;
      if (isFresh(tried.get(p.id), online ? freshMs() : 60000, nowMs)) continue;
      tried.set(p.id, nowMs);
      load(p);
    }
    const fmt = makeFmt(units.get());
    const rows = list.map((p) => rowOf(p, held.get(p.id), nowMs, online, today));
    const words = rows.map((r) => {
      const day = r.other ? `${d(new Date(`${r.date}T12:00:00`), { weekday: "short" })} ` : "";
      return { name: r.name, time: r.min === null ? "" : `${day}${clockWords(r.min)}`, temp: r.temp === null ? "" : fmt.temp(r.temp), age: r.age === null ? "" : t("ring.placeAge", { ago: duration(r.age) }) };
    });
    el.hidden = false;
    const key = JSON.stringify(words);
    if (shownAs === key) return;
    shownAs = key;
    el.innerHTML = words.map((w, i) => `<li class="rg-place" data-c="${COLOURS[i]}"><i aria-hidden="true"></i><span class="rg-pname" dir="auto">${esc(w.name)}</span>${w.time ? ` <time>${esc(w.time)}</time>` : ""}${w.temp ? ` <b>${esc(w.temp)}</b>` : ""}${w.age ? ` <small>${esc(w.age)}</small>` : ""}</li>`).join("");
  };
  return { draw, none };
}
