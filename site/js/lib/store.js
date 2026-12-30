// Device-only storage. Personal values (city, units, cached weather, the card layout) live here and
// nowhere else. Schema is versioned; migrations are additive and numbered. Never in the release cache.
import { markFailed, markOk, reasonOf } from "./save-state.js";
const KEY = "myday.store";
const SCHEMA = 14;

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    return migratePlaces(migrate(raw ? JSON.parse(raw) : {}));
  } catch (err) {
    // A damaged store starts fresh, but the old text is kept beside it so nothing typed is lost
    // for good (it never leaves this device).
    try { if (raw) localStorage.setItem(KEY + ".damaged", scrubDamaged(raw)); } catch (err2) { /* storage full or blocked */ }
    const fresh = migrate({});
    // Kept until the person has undone or dismissed it (Settings): the safety copy of an earlier day is the only
    // good setup, and safety-copy.js keeps it beside the daily ones while this is set. The value is that start's time.
    if (raw) fresh.damaged = Date.now();
    return migratePlaces(fresh);
  }
}

// The damaged copy must hold no secret. Old releases kept the app key and the calendar links in plain
// text under "secrets" (and "appKey", "links"); those members are cut out, and any web address that
// looks like a private calendar link is masked. The text cannot be parsed, so this is a tolerant scan.
const SECRET_MEMBER = /"(?:secrets|appKey|links)"\s*:\s*/g;
const PRIVATE_URL = /https?:\/\/[^\s"'\\]*(?:ical|\.ics|private-)[^\s"'\\]*/gi;

function valueEnd(text, i) {
  const open = text[i];
  if (open === '"') {
    for (let j = i + 1; j < text.length; j += 1) {
      if (text[j] === "\\") j += 1;
      else if (text[j] === '"') return j + 1;
    }
    return text.length;
  }
  if (open === "{" || open === "[") {
    let depth = 0;
    let inStr = false;
    for (let j = i; j < text.length; j += 1) {
      const ch = text[j];
      if (inStr) {
        if (ch === "\\") j += 1;
        else if (ch === '"') inStr = false;
      } else if (ch === '"') inStr = true;
      else if (ch === "{" || ch === "[") depth += 1;
      else if (ch === "}" || ch === "]") { depth -= 1; if (depth === 0) return j + 1; }
    }
    return text.length;   // unbalanced (that is why it is damaged): drop the rest, nothing leaks
  }
  let j = i;
  while (j < text.length && !",}]".includes(text[j])) j += 1;
  return j;
}

function scrubDamaged(raw) {
  let out = "";
  let from = 0;
  SECRET_MEMBER.lastIndex = 0;
  let m;
  while ((m = SECRET_MEMBER.exec(raw)) !== null) {
    if (m.index < from) continue;
    const start = m.index + m[0].length;
    const end = valueEnd(raw, start);
    out += raw.slice(from, start) + "null";
    from = end;
    SECRET_MEMBER.lastIndex = end;
  }
  out += raw.slice(from);
  return out.replace(PRIVATE_URL, "removed");
}

// Copies of the damaged text written by older releases are cleaned once at start-up.
function scrubOldDamaged() {
  try {
    const old = localStorage.getItem(KEY + ".damaged");
    if (!old) return;
    const clean = scrubDamaged(old);
    if (clean !== old) localStorage.setItem(KEY + ".damaged", clean);
  } catch (err) {
    // Storage blocked: nothing can be read or written anyway.
  }
}

// The first card every install gets. Slice 6 (quiz and presets) adds more; nothing here is removed.
function firstLayout() {
  return {
    schema: 1,
    mode: "stack",
    cards: [{ cid: "c-weather", pieceId: null, type: "weather", collapsed: false, size: "full", span: 1, config: {} }],
  };
}

function migrate(data) {
  if (typeof data !== "object" || data === null) data = {};
  const fresh = !data.schema;
  if (!data.schema) data.schema = 1;
  // 1 -> 2 (slice 3): add the card layout. place, units and weather are kept as they are.
  if (data.schema < 2) {
    if (!data.layout || !Array.isArray(data.layout.cards)) data.layout = firstLayout();
    data.schema = 2;
  }
  // 2 -> 3 (slice 13): add the calendar card under the weather card, once. Nothing is removed or reordered.
  if (data.schema < 3) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "calendar")) {
      cards.push({ cid: "c-calendar", pieceId: null, type: "calendar", collapsed: false, size: "compact", span: 1, config: {} });
    }
    data.schema = 3;
  }
  // 3 -> 4 (slice 8): add the notes and shopping list cards at the end, once. Nothing is removed or reordered.
  if (data.schema < 4) {
    const cards = data.layout.cards;
    for (const type of ["notes", "shopping"]) {
      if (!cards.some((c) => c && c.type === type)) {
        cards.push({ cid: `c-${type}`, pieceId: null, type, collapsed: false, size: "compact", span: 1, config: {} });
      }
    }
    data.schema = 4;
  }
  // 4 -> 5 (slice 15): add the budget card at the end, once. Nothing is removed or reordered.
  if (data.schema < 5) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "budget")) {
      cards.push({ cid: "c-budget", pieceId: null, type: "budget", collapsed: false, size: "full", span: 1, config: {} });
    }
    data.schema = 5;
  }
  // 5 -> 6 (slice 13b): the owner's calendar list. Numbered 6 because slices 8 and 15 own steps 4 and 5;
  // this PR merges after both (merge order 23, 28, 30). The step is idempotent (it seeds only when absent).
  // The three slice 13 calendars that have a saved link become entries under their old ids and colours, so links, cached events and chips all survive.
  if (data.schema < 6) {
    if (!Array.isArray(data.calendars)) {
      const links = (data.secrets && data.secrets.links) || {};
      const seed = [["gmail", "Gmail", "sky"], ["outlook", "Outlook", "navy"], ["work", "Outlook work", "purple"]];
      data.calendars = seed.filter(([id]) => links[id]).map(([id, name, colour]) => ({ id, name, colour, kind: "link", enabled: true }));
    }
    data.schema = 6;
  }
  // 6 -> 7 (slice 14): add the My days card at the end, once. Nothing is removed or reordered.
  // Numbered 7 because slice 13b (PR 30) owns step 6; this PR merges after it. The step is
  // idempotent (it adds the card only when absent), so an install at 5 runs it safely either way.
  if (data.schema < 7) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "mycal")) {
      cards.push({ cid: "c-mycal", pieceId: null, type: "mycal", collapsed: false, size: "full", span: 1, config: {} });
    }
    data.schema = 7;
  }
  // 7 -> 8 (slice 9): add the News card at the end, once. Nothing is removed or reordered.
  // The step is idempotent (it adds the card only when absent), so a branch that also claims 8 cannot double it.
  if (data.schema < 8) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "news")) {
      cards.push({ cid: "c-news", pieceId: null, type: "news", collapsed: false, size: "full", span: 1, config: {} });
    }
    data.schema = 8;
  }
  // 8 -> 9 (glance line): add the At a glance card at the top of Today, once. Nothing is removed or reordered.
  // Idempotent (it adds the card only when absent), so a branch that also claims 9 cannot double it.
  if (data.schema < 9) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "glance")) {
      cards.unshift({ cid: "c-glance", pieceId: null, type: "glance", collapsed: false, size: "compact", span: 1, config: {} });
    }
    data.schema = 9;
  }
  // 9 -> 10 (slice C1): add the To-do card after At a glance, once. Nothing is removed or reordered.
  if (data.schema < 10) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "todo")) {
      const at = cards.findIndex((c) => c && c.type === "glance");
      cards.splice(at >= 0 ? at + 1 : cards.length, 0, { cid: "c-todo", pieceId: null, type: "todo", collapsed: false, size: "compact", span: 1, config: {} });
    }
    data.schema = 10;
  }
  // 10 -> 11 (slice C2): add the Calm card at the end, once. Nothing is removed or reordered.
  if (data.schema < 11) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "calm")) cards.push({ cid: "c-calm", pieceId: null, type: "calm", collapsed: true, size: "compact", span: 1, config: {} });
    data.schema = 11;
  }
  // 11 -> 12 (slice 11): add the Stocks card at the end, folded, once. Nothing is removed or reordered.
  if (data.schema < 12) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "stocks")) cards.push({ cid: "c-stocks", pieceId: null, type: "stocks", collapsed: true, size: "full", span: 1, config: {} });
    data.schema = 12;
  }
  // 12 -> 13 (slice 6): the quiz record. A brand new install starts "pending" (the quiz runs once);
  // an install that already has data starts "none" and is never sent to the quiz. Additive, idempotent.
  if (data.schema < 13) {
    if (!data.quiz || typeof data.quiz !== "object") data.quiz = { state: fresh ? "pending" : "none" };
    data.schema = 13;
  }
  // 13 -> 14 (slice E4): add the Tools card at the end, folded, once. Nothing is removed or reordered.
  if (data.schema < 14) {
    const cards = data.layout.cards;
    if (!cards.some((c) => c && c.type === "tools")) cards.push({ cid: "c-tools", pieceId: null, type: "tools", collapsed: true, size: "compact", span: 1, config: {} });
    data.schema = 14;
  }
  data.schema = Math.max(data.schema, SCHEMA);
  return data;
}

// Several weather places (2026-12-03). Keyed on the missing "places" list rather than a schema
// number, because open branches already claim schema 4 and 5; it runs once and is additive.
// The single "place" is kept (as the first place) so an older build still works after a rollback.
// The first weather card is bound to that place, so no second card appears.
export function newId(prefix) {
  const a = new Uint8Array(6);
  (globalThis.crypto || { getRandomValues: (x) => x.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(a);
  return prefix + Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

function migratePlaces(data) {
  if (Array.isArray(data.places)) return data;
  const place = data.place && typeof data.place === "object" ? { ...data.place, id: data.place.id || newId("pl-") } : null;
  data.places = place ? [place] : [];
  if (place) {
    data.place = place;
    const cards = data.layout && Array.isArray(data.layout.cards) ? data.layout.cards : [];
    const first = cards.find((c) => c && c.type === "weather" && !(c.config && c.config.placeId));
    if (first) first.config = { ...(first.config || {}), placeId: place.id };
  }
  // Saved at once, so the new ids never change between visits.
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (err) {
    // Storage blocked: the ids hold for this visit; the next set() retries and shows the bar.
    markFailed("store", async () => persist(), reasonOf(err));
  }
  return data;
}

let data = load();
scrubOldDamaged();
// The store as this page found it, for the safety copy (lib/safety-copy.js): taken before any change.
export const opening = JSON.stringify(data);

// MP-7: once another window starts a restore, this one holds its older copy and must not write it back.
let held = false;
export const isHeld = () => held;
export const onDisk = (key) => {
  try { return key in JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (err) { return false; }
};
if (typeof addEventListener === "function") {
  addEventListener("storage", (e) => { if (e.key === KEY && e.newValue && e.newValue.includes('"restoring":')) held = true; });
}

export function get(key, fallback = null) {
  return key in data ? data[key] : fallback;
}

// Writes the whole store. On failure the data stays in `data` (memory), the "Not saved" bar shows,
// and the write is retried until it works. Returns true when saved.
function persist() {
  if (held) {
    markFailed("store", async () => false, "storage blocked");
    return false;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    markOk("store");
    return true;
  } catch (err) {
    markFailed("store", async () => persist(), reasonOf(err));
    return false;
  }
}

// Returns true when the write reached the device (false: kept in memory, bar shown, retried).
export function set(key, value) {
  data[key] = value;
  return persist();
}

export function remove(key) {
  delete data[key];
  return set("schema", data.schema);
}
