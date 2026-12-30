// Save state: tells the person when a write did not reach the device, and keeps retrying it.
// Each writer registers its failure under an id with a retry function that returns true when the
// write now succeeded. The data itself stays in the writer's memory (store.js `data`, pieces.js
// `memory`), so nothing typed is lost. Pure logic here; the bar is drawn by save-bar.js.
import { t } from "./i18n.js";
const failed = new Map();   // id -> { retry, reason }
const listeners = new Set();
let timer = null;
let delay = 0;
const FIRST = 4000;
const MAX = 60000;

export function reasonOf(err) {
  const name = err && err.name;
  if (name === "QuotaExceededError" || (err && err.code === 22) || name === "NS_ERROR_DOM_QUOTA_REACHED") return "storage full";
  return "storage blocked";
}

export function message() {
  const reasons = [...failed.values()].map((f) => f.reason);
  if (!reasons.length) return "";
  return t("shell.notSaved", { reason: t(reasons.includes("storage full") ? "shell.storageFull" : "shell.storageBlocked") });
}

// A write that has not started yet (it waits for the day's safety copy): unsaved, but nothing has failed.
let waiting = 0;
export function hold() {
  waiting += 1;
  let held = true;
  return () => { if (held) { held = false; waiting -= 1; } };
}

export function isPending() { return failed.size > 0 || waiting > 0; }

export function onChange(fn) {
  listeners.add(fn);
  fn(message());   // a failure that happened before the bar existed (first write at start-up) still shows
  return () => listeners.delete(fn);
}

// Draws the message again, for when the strings arrive after a failure was already shown.
export function refresh() { emit(); }

function emit() {
  for (const fn of [...listeners]) {
    try { fn(message()); } catch (err) { /* a listener must not break saving */ }
  }
}

function schedule() {
  // No timer outside a page (jsc runs timers at once, which would spin the retry loop in tests and parse checks).
  if (timer !== null || !failed.size || typeof document === "undefined" || typeof setTimeout !== "function") return;
  delay = delay ? Math.min(delay * 2, MAX) : FIRST;
  timer = setTimeout(() => { timer = null; retryAll(); }, delay);
}

export function markFailed(id, retry, reason) {
  failed.set(id, { retry, reason });
  emit();
  schedule();
}

export function markOk(id) {
  if (!failed.delete(id)) return;
  if (!failed.size) {
    delay = 0;
    if (timer !== null) { clearTimeout(timer); timer = null; }
  }
  emit();
}

// Tries every queued write once. Safe to call at any time (on return to the app, on "online").
export async function retryAll() {
  if (timer !== null) { clearTimeout(timer); timer = null; }
  for (const [id, f] of [...failed]) {
    let ok = false;
    try { ok = await f.retry(); } catch (err) { ok = false; }
    if (ok) markOk(id);
  }
  schedule();
}

// Test helper: forget everything.
export function reset() {
  failed.clear();
  if (timer !== null) { clearTimeout(timer); timer = null; }
  delay = 0;
  emit();
}
