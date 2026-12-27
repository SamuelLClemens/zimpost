// Asks the browser once per visit to keep this site's storage (navigator.storage.persist): on the
// first save a person makes, or when Settings is opened. Without it a phone may clear IndexedDB when
// space runs low. A "no" changes nothing, and the Export and Back up buttons stay the safety net.
let asked = null;

// Returns one promise per visit that settles when the browser has answered. It never rejects.
export function requestPersistence() {
  if (asked) return asked;
  asked = Promise.resolve();
  try {
    const s = typeof navigator !== "undefined" ? navigator.storage : null;
    if (s && typeof s.persist === "function") asked = Promise.resolve(s.persist()).then(() => {}, () => {});
  } catch (err) {
    // No storage manager: nothing to ask.
  }
  return asked;
}
