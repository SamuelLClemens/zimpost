// The last temperature and time zone of the other places on the ring (RING-3). Its own storage key, outside the store
// that backups and safety copies read, and pruned to the places in the list. It can be lost at any time: it is read again.
export const KEY = "myday.placewx";

function load() {
  try {
    const got = JSON.parse(localStorage.getItem(KEY) || "{}");
    return got && typeof got === "object" && !Array.isArray(got) ? got : {};
  } catch (err) { return {}; }
}
function save(all) {
  try {
    if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all));
    else localStorage.removeItem(KEY);
  } catch (err) { /* storage full or blocked: the reading stays in memory only */ }
}
const only = (all, ids) => Object.fromEntries(Object.entries(all).filter(([id]) => ids.includes(id)));

export const read = (id) => load()[id] || null;
export const write = (id, entry, ids) => save(only({ ...load(), [id]: entry }, ids));
export function prune(ids) {
  const all = load();
  if (Object.keys(all).some((id) => !ids.includes(id))) save(only(all, ids));
}
