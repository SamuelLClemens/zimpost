// Device-only storage. Personal values (city, units, cached weather) live here and nowhere else.
// Schema is versioned; changes are additive and migrate from v1. Never stored in the release cache.
const KEY = "myday.store";
const SCHEMA = 1;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return migrate(raw ? JSON.parse(raw) : {});
  } catch (err) {
    return migrate({});
  }
}

function migrate(data) {
  if (typeof data !== "object" || data === null) data = {};
  if (!data.schema) data.schema = 1;
  // Future migrations: if (data.schema < 2) { ...add fields...; data.schema = 2; }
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
