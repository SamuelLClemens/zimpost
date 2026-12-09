// Meals and recipes: pure helpers for the card's `doc` piece (no DOM, no network).
//   { schema: 1, recipes: [ { id, name, ingredients: [text], method } ], plan: { "YYYY-MM-DD": { lunch, dinner } } }
// A plan slot holds a recipe id or free text (for "pasta at Sam's"). Every recipe is typed by the owner.
export const MAX_RECIPES = 100;
export const MAX_ING = 60;
export const SLOTS = ["lunch", "dinner"];
const pad = (n) => String(n).padStart(2, "0");

export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Monday of the week that holds `date`, as a local date.
export function weekStart(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function weekDays(start) {
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export function normalise(doc) {
  const d = doc && typeof doc === "object" ? doc : {};
  return {
    schema: 1,
    recipes: Array.isArray(d.recipes) ? d.recipes.filter((r) => r && typeof r.id === "string" && typeof r.name === "string") : [],
    plan: d.plan && typeof d.plan === "object" && !Array.isArray(d.plan) ? d.plan : {},
  };
}

// One ingredient per line; blank lines dropped, long lines cut, at most MAX_ING.
export function parseIngredients(text) {
  return String(text || "").split(/\r?\n/).map((s) => s.trim().slice(0, 120)).filter(Boolean).slice(0, MAX_ING);
}

let n = 0;
export function newId() {
  n += 1;
  return `rc-${Date.now().toString(36)}${n.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// Adds a recipe (no id) or replaces one (same id). Returns { doc } or { error }.
export function saveRecipe(doc, rec) {
  const d = normalise(doc);
  const name = String(rec.name || "").trim().slice(0, 80);
  if (!name) return { error: "name", doc: d };
  const item = { id: rec.id || newId(), name, ingredients: parseIngredients(Array.isArray(rec.ingredients) ? rec.ingredients.join("\n") : rec.ingredients), method: String(rec.method || "").slice(0, 4000) };
  const at = d.recipes.findIndex((r) => r.id === item.id);
  if (at < 0 && d.recipes.length >= MAX_RECIPES) return { error: "full", doc: d };
  const recipes = at < 0 ? [...d.recipes, item] : d.recipes.map((r, i) => (i === at ? item : r));
  return { doc: { ...d, recipes }, id: item.id };
}

// Removing a recipe also clears the plan slots that pointed at it.
export function removeRecipe(doc, id) {
  const d = normalise(doc);
  const plan = {};
  for (const [day, slots] of Object.entries(d.plan)) {
    const kept = {};
    for (const [slot, v] of Object.entries(slots || {})) if (v !== id) kept[slot] = v;
    if (Object.keys(kept).length) plan[day] = kept;
  }
  return { ...d, recipes: d.recipes.filter((r) => r.id !== id), plan };
}

// value: "" clears; a recipe id or free text sets.
export function setSlot(doc, day, slot, value) {
  const d = normalise(doc);
  const v = String(value || "").trim().slice(0, 80);
  const slots = { ...(d.plan[day] || {}) };
  if (v) slots[slot] = v; else delete slots[slot];
  const plan = { ...d.plan };
  if (Object.keys(slots).length) plan[day] = slots; else delete plan[day];
  return { ...d, plan };
}

// What a slot shows: the recipe it points to, or its own text.
export function slotLabel(doc, v) {
  if (!v) return "";
  const r = doc.recipes.find((x) => x.id === v);
  return r ? r.name : v;
}

// Ingredients of every recipe planned in the given days, in order, each name once.
export function weekIngredients(doc, days) {
  const seen = new Set();
  const out = [];
  for (const day of days) {
    for (const slot of SLOTS) {
      const r = doc.recipes.find((x) => x.id === (doc.plan[day] || {})[slot]);
      if (!r) continue;
      for (const ing of r.ingredients) {
        const k = ing.toLowerCase().replace(/\s+/g, " ");
        if (!seen.has(k)) { seen.add(k); out.push(ing); }
      }
    }
  }
  return out;
}

// Plan entries older than eight weeks are dropped so the piece stays small.
export function prune(doc, today) {
  const d = normalise(doc);
  const cut = ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 56));
  const plan = {};
  for (const [day, v] of Object.entries(d.plan)) if (day >= cut) plan[day] = v;
  return { ...d, plan };
}
