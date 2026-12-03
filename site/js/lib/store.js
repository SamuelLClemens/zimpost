// Device-only storage. Personal values (city, units, cached weather, the card layout) live here and
// nowhere else. Schema is versioned; migrations are additive and numbered. Never in the release cache.
const KEY = "myday.store";
const SCHEMA = 7;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return migrate(raw ? JSON.parse(raw) : {});
  } catch (err) {
    return migrate({});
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
  data.schema = Math.max(data.schema, SCHEMA);
  return data;
}

let data = load();

export function get(key, fallback = null) {
  return key in data ? data[key] : fallback;
}

export function set(key, value) {
  data[key] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (err) {
    // Storage blocked or full: the app keeps working for this visit.
  }
}

export function remove(key) {
  delete data[key];
  set("schema", data.schema);
}
