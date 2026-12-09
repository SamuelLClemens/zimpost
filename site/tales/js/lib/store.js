// The only localStorage code in this section. Keys start with "tales." and are never derived from
// the product name. Storage can throw (private mode, full disk): every call is guarded and a failed
// write keeps the value in memory for this visit. Only a language choice is stored in the shell.
const PREFIX = "tales.";
const memory = new Map();
let failed = false;

export function get(key, fallback = null) {
  if (memory.has(key)) return memory.get(key);
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

// Returns true when the write reached the device.
export function set(key, value) {
  memory.set(key, value);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    failed = false;
    return true;
  } catch (err) {
    failed = true;
    return false;
  }
}

export function lastWriteFailed() { return failed; }
