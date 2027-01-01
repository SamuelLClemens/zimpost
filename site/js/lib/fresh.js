// When a reading may be fetched again, and how old it is (FRESH-1). No timers: callers ask on return or reconnect.
import { t, d } from "./i18n.js";

// The phone's time of a reading: the server says how old it is, so a wrong phone clock does not matter.
export const stamp = (got, now = Date.now()) => (got && Number.isFinite(got.age) ? now - got.age : (got && got.fetchedAt) || now);
// A time in the future (a negative age) is stale.
export const isFresh = (at, floor, now = Date.now()) => at > 0 && now >= at && now - at < floor;

export function ageText(at, now = Date.now()) {
  const min = Math.max(0, Math.round((now - at) / 60000));
  if (min < 1) return t("age.now");
  if (min < 60) return t("age.min", { n: min });
  return min < 1440 ? t("age.hours", { n: Math.round(min / 60) }) : d(at, { day: "numeric", month: "short" });
}

// Failures that never reached a provider need no pause.
const QUIET = ["no_key", "unauthorized", "offline"];
const MAX_WAIT = 15 * 60000;
const bad = new Map();
const running = new Map();

// The error code while a request is still backing off, else "".
export function waiting(key, now = Date.now()) {
  const x = bad.get(key);
  return x && now < x.until && x.until - now <= MAX_WAIT ? x.code : "";
}
export const passed = (key) => bad.delete(key);
export function failed(key, code, now = Date.now()) {
  if (QUIET.includes(code)) return;
  const n = bad.has(key) ? bad.get(key).n + 1 : 0;
  bad.set(key, { n, code, until: now + Math.min(MAX_WAIT, (code === "rate_limited" || code.startsWith("limit_") ? 60000 : 30000) * 2 ** n) });
}

// One request per key at a time. `force` (a tap) skips the pause, not the sharing.
export function once(key, run, force) {
  if (running.has(key)) return running.get(key);
  const code = !force && waiting(key);
  if (code) return Promise.reject(Object.assign(new Error(code), { code }));
  const p = new Promise((done) => done(run())).then(
    (v) => { running.delete(key); passed(key); return v; },
    (err) => { running.delete(key); failed(key, (err && err.code) || "server"); throw err; });
  running.set(key, p);
  return p;
}
