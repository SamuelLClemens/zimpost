// Values that must stay on this phone: the app key and the secret calendar links. The owner pastes
// them in Settings; nothing in the repo, a URL or a log ever holds them. They are never part of a
// piece, so export and sync (which read pieces only) cannot carry them. Slice 13b moves this to an
// encrypted store; the functions below stay the same.
import * as store from "./store.js";

const KEY = "secrets";

function read() {
  const v = store.get(KEY);
  return v && typeof v === "object" ? v : {};
}

export const appKey = () => read().appKey || "";

export function setAppKey(value) {
  const s = read();
  if (value) s.appKey = value; else delete s.appKey;
  store.set(KEY, s);
}

export const link = (id) => (read().links || {})[id] || "";

export function setLink(id, value) {
  const s = read();
  s.links = s.links || {};
  if (value) s.links[id] = value; else delete s.links[id];
  store.set(KEY, s);
}

// Only the host is ever shown or reported, never the rest of a link.
export function hostOf(value) {
  try { return new URL(value).hostname; } catch (err) { return ""; }
}

export const linkHost = (id) => hostOf(link(id));
