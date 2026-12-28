// "Saved items" (SAFE-0): things the person typed or added that a backup file would hold and that are still
// there now. A card, an empty or cached record (weather, glance, scores, prices, news taste) or a deleted
// item does not count, so an untouched install has none. Pure, tested by scripts/test_export_due.js.
import { fold } from "./cal-log.js";
import { live, folders, isEmpty } from "./note-doc.js";

const some = (v) => Array.isArray(v) && v.length > 0;
const OWN_FOLDERS = folders(null).length; // the preset folders are not the person's

const HAS = {
  notes: (d) => live(d).some((n) => !isEmpty(n)) || folders(d).length > OWN_FOLDERS,
  people: (d) => some(d.people),
  meals: (d) => some(d.recipes) || Object.keys(d.plan || {}).length > 0,
  stocks: (d) => some(d.picks),
  sports: (d) => some(d.leagues),
  news: (d) => some(d.saved),
};

// A list, budget, diary or calendar piece is a log of changes; what is live after folding it counts.
const holds = (rec) => {
  const d = rec && rec.data;
  if (!d || typeof d !== "object") return false;
  if (Array.isArray(d.ops)) return fold(d).some((i) => i.kind !== "tick"); // a tick outlives its removed habit
  return Object.hasOwn(HAS, rec.type) && HAS[rec.type](d);
};

export function hasSaved(records, places, calendars) {
  return some(places) || some(calendars) || (Array.isArray(records) && records.some(holds));
}
