// The owner's calendar list (design 1.6, owner decision 2026-12-03). Each calendar has its own name
// and colour, shown on the dots, day rows and chips. Device config only (store key "calendars"),
// never in a piece. Secret links and sign-in tokens live apart, keyed by the entry id.
import * as store from "./store.js";

const KEY = "calendars";
// Colour keys map to --cal-* tokens in css/tokens.css (measured by scripts/check_contrast.py).
export const PALETTE = [
  { key: "sky", label: "Sky blue" }, { key: "navy", label: "Navy" }, { key: "purple", label: "Purple" },
  { key: "green", label: "Green" }, { key: "teal", label: "Teal" }, { key: "pink", label: "Pink" },
  { key: "slate", label: "Grey" }, { key: "sun", label: "Sunflower" },
];
const COLOURS = new Set(PALETTE.map((p) => p.key));
export const MAX_NAME = 40;
export const ID_RE = /^[a-z0-9-]{1,40}$/;

const cleanName = (value) => String(value || "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
export const colourOk = (key) => COLOURS.has(key);

function valid(c) {
  return c && typeof c === "object" && ID_RE.test(c.id || "") && (c.kind === "link" || c.kind === "google");
}

export function list() {
  const raw = store.get(KEY);
  if (!Array.isArray(raw)) return [];
  return raw.filter(valid).map((c) => ({
    ...c,
    name: cleanName(c.name) || "Calendar",
    colour: colourOk(c.colour) ? c.colour : "slate",
    enabled: c.enabled !== false,
  }));
}

export const get = (id) => list().find((c) => c.id === id) || null;

function save(all) { store.set(KEY, all); }

// A random id, never built from the name (names are personal and can change).
function newId() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `c-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

// The first palette colour no calendar uses yet, so a new calendar stands out by default.
export function freeColour() {
  const used = new Set(list().map((c) => c.colour));
  const free = PALETTE.find((p) => !used.has(p.key) && p.key !== "sun");
  return free ? free.key : "slate";
}

export function add({ name, colour, kind, extra }) {
  const entry = { ...(extra || {}), id: newId(), name: cleanName(name) || "Calendar", colour: colourOk(colour) ? colour : freeColour(), kind, enabled: true };
  save([...list(), entry]);
  return entry;
}

export function update(id, patch) {
  const all = list().map((c) => {
    if (c.id !== id) return c;
    const next = { ...c };
    if ("name" in patch) next.name = cleanName(patch.name) || c.name;
    if ("colour" in patch && colourOk(patch.colour)) next.colour = patch.colour;
    if ("enabled" in patch) next.enabled = Boolean(patch.enabled);
    return next;
  });
  save(all);
}

export function remove(id) { save(list().filter((c) => c.id !== id)); }
