// Private calendar layers (Mekonging's personal cards, ported). Pure helpers and the layer list: no
// storage, no network, no crypto here, so they can be tested without a browser. The data they work on
// lives only in the encrypted private vault (private-vault.js) and never in a piece, a URL or a log.
// Wording is neutral. This is a personal log, not medical advice.

export const LAYERS = [
  { id: "mood", label: "Mood and notes", short: "Mood", kinds: ["Great", "Good", "Okay", "Low", "Rough", "Note"] },
  { id: "habits", label: "Habits", short: "Habits", kinds: ["Exercise", "Water", "Sleep", "Meditation", "Reading", "Other"] },
  { id: "cycle", label: "Cycle and symptoms", short: "Cycle", kinds: ["Period started", "Period ended", "Light flow", "Medium flow", "Heavy flow", "Cramps", "Headache", "Tired", "Other"] },
  { id: "intimacy", label: "Intimacy and pregnancy", short: "Intimacy", kinds: ["Intimacy", "Pregnancy test", "Pregnancy note", "Appointment"] },
];

export const layer = (id) => LAYERS.find((l) => l.id === id) || null;

export function blankData() {
  return { v: 1, hide: false, show: { mood: true, habits: true, cycle: true, intimacy: true }, entries: [] };
}

// Returns a cleaned copy of whatever was decrypted, so a damaged value never breaks the card.
export function normalise(raw) {
  const base = blankData();
  if (!raw || typeof raw !== "object") return base;
  const show = { ...base.show, ...(raw.show && typeof raw.show === "object" ? raw.show : {}) };
  const entries = (Array.isArray(raw.entries) ? raw.entries : []).filter((e) =>
    e && typeof e.id === "string" && layer(e.layer) && /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") && typeof e.kind === "string")
    .map((e) => ({ id: e.id, layer: e.layer, date: e.date, kind: e.kind.slice(0, 40), note: String(e.note || "").slice(0, 500) }));
  return { v: 1, hide: raw.hide === true, show, entries };
}

export function addEntry(data, entry, id) {
  const l = layer(entry.layer);
  if (!l || !l.kinds.includes(entry.kind) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) return data;
  return { ...data, entries: [...data.entries, { id, layer: entry.layer, date: entry.date, kind: entry.kind, note: String(entry.note || "").trim().slice(0, 500) }] };
}

export const removeEntry = (data, id) => ({ ...data, entries: data.entries.filter((e) => e.id !== id) });

// A restore only adds: every entry and switch on the phone stays as it is (MP-7, D4).
export function merge(have, incoming) {
  const ids = new Set(have.entries.map((e) => e.id));
  return { ...have, entries: [...have.entries, ...normalise(incoming).entries.filter((e) => !ids.has(e.id))] };
}

// Entries of the layers that are switched on, nothing at all while the layers are hidden.
export function visible(data) {
  if (!data || data.hide) return [];
  return data.entries.filter((e) => data.show[e.layer] !== false);
}

export const onDay = (data, ds) => visible(data).filter((e) => e.date === ds);

// The layer ids present on a day, in layer order, for the small marks.
export function layersOn(data, ds) {
  const have = new Set(onDay(data, ds).map((e) => e.layer));
  return LAYERS.filter((l) => have.has(l.id)).map((l) => l.id);
}

// Delay after a wrong PIN: none for the first four misses, then 30 s doubling to a 15 minute cap.
export function lockoutMs(fails) {
  if (fails < 5) return 0;
  return Math.min(15 * 60 * 1000, 30000 * 2 ** (fails - 5));
}

export const pinOk = (pin) => /^\d{4,8}$/.test(String(pin));
