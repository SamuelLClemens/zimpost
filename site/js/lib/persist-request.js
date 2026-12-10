// Asks the browser once per visit to keep this site's storage (navigator.storage.persist), on the
// first save a person makes. Without it a phone may clear IndexedDB when space runs low. The answer
// is not needed: a "no" changes nothing, and the Export and Back up buttons stay the safety net.
let asked = false;

export function requestPersistence() {
  if (asked) return;
  asked = true;
  try {
    const s = typeof navigator !== "undefined" ? navigator.storage : null;
    if (s && typeof s.persist === "function") Promise.resolve(s.persist()).catch(() => {});
  } catch (err) {
    // No storage manager: nothing to ask.
  }
}
