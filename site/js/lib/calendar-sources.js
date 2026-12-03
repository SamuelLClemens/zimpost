// The calendar capability (core, design 1.6), Show only part. The core holds the secret links; the
// widget only ever gets events and short notices. Remote events are cached on this device so the
// card opens at once and works offline. One failing source never hides the others.
import * as secrets from "./secrets.js";
import * as store from "./store.js";
import { api } from "./api.js";
import { ymd, hhmm, addDays } from "./cal-log.js";
import * as days from "./mycal-source.js";

export const SOURCES = [
  { id: "gmail", label: "Gmail", cls: "gmail", url: "https://calendar.google.com/", open: "Open in Google" },
  { id: "outlook", label: "Outlook", cls: "outlook", url: "https://outlook.live.com/calendar/", open: "Open in Outlook" },
  { id: "work", label: "Outlook work", cls: "work", url: "https://outlook.office.com/calendar/", open: "Open in Outlook" },
];
// The hosts the server accepts for a Show only link (functions/api/calendar.js keeps the same list).
export const ALLOWED_HOSTS = ["calendar.google.com", "outlook.office365.com", "outlook.live.com"];
const CACHE_KEY = "calcache";
const FRESH_MS = 5 * 60 * 1000;
const inflight = new Map();

export function sources() {
  return SOURCES.map((s) => ({ ...s, mode: secrets.link(s.id) ? "show" : "off" }));
}

const readCache = () => { const c = store.get(CACHE_KEY); return c && typeof c === "object" ? c : {}; };
function writeCache(id, entry) {
  const all = readCache();
  all[id] = entry;
  store.set(CACHE_KEY, all);
}

// Called when a link is removed: its events leave this phone too.
export function forget(id) {
  const all = readCache();
  delete all[id];
  store.set(CACHE_KEY, all);
}

// One server event to one entry per day it touches (all-day events cover several days).
function perDay(ev, source) {
  const base = { id: ev.id, source, title: ev.title, place: ev.place || "", allDay: Boolean(ev.allDay) };
  if (ev.allDay) {
    const out = [];
    for (let d = ev.start, n = 0; d < ev.end && n < 62; d = addDays(d, 1), n++) out.push({ ...base, date: d, time: "", end: "" });
    return out;
  }
  const s = new Date(ev.start);
  const e = new Date(ev.end);
  if (Number.isNaN(s.getTime())) return [];
  return [{ ...base, date: ymd(s), time: hhmm(s), end: Number.isNaN(e.getTime()) ? "" : hhmm(e) }];
}

function snapshot(from, to, active) {
  const cache = readCache();
  const events = [];
  const notices = [];
  for (const s of active) {
    const entry = cache[s.id];
    if (!entry) continue;
    for (const ev of entry.events || []) {
      for (const day of perDay(ev, s.id)) if (day.date >= from && day.date <= to) events.push(day);
    }
    if (entry.error) notices.push({ source: s.id, label: s.label, error: entry.error, at: entry.at || 0 });
  }
  return { events, notices };
}

function refresh(source, from, to) {
  const cached = readCache()[source.id];
  if (cached && !cached.error && cached.from <= from && cached.to >= to && Date.now() - cached.at < FRESH_MS) return Promise.resolve();
  const key = `${source.id}|${from}|${to}`;
  if (inflight.has(key)) return inflight.get(key);
  const job = api("calendar", { source: source.id, mode: "show", link: secrets.link(source.id), from, to })
    .then((data) => {
      writeCache(source.id, { at: Date.now(), from, to, events: Array.isArray(data.events) ? data.events : [], error: null });
    })
    .catch((err) => {
      const old = readCache()[source.id] || {};
      writeCache(source.id, { ...old, events: old.events || [], error: (err && err.code) || "server" });
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, job);
  return job;
}

// Calls onUpdate({ events, notices }) at once from the cache, and again as each source answers.
// from and to are local "YYYY-MM-DD", at most 62 days apart.
export function load(from, to, onUpdate) {
  const active = sources().filter((s) => s.mode === "show");
  const emit = () => onUpdate(snapshot(from, to, active));
  emit();
  return Promise.all(active.map((s) => refresh(s, from, to).then(emit, emit)));
}

// What the widget receives as ctx.calendar.
export const handle = { sources, load, days: days.handle };
