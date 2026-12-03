// Device-only storage. Personal values (city, units, cached weather, the card layout) live here and
// nowhere else. Schema is versioned; migrations are additive and numbered. Never in the release cache.
const KEY = "myday.store";
const SCHEMA = 6;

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
