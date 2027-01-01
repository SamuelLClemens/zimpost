// Weather places (2026-12-03): the list typed in Settings, one weather card per place on Home.
// Places live on this device only (store.js). Ids are random, so no card or piece id ever holds
// a place name. The first place is also kept as "place" for older builds and other widgets.
import * as store from "./store.js";

export function list() {
  const all = store.get("places");
  return Array.isArray(all) ? all : [];
}

function save(all) {
  store.set("places", all);
  if (all.length) store.set("place", all[0]);
  else store.remove("place");
}

const same = (a, b) => Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;

// The place a card shows: its own, or none (the card then asks for a place).
export function forCard(card) {
  const id = card && card.config && card.config.placeId;
  return (id && list().find((p) => p.id === id)) || null;
}

function cardsOf(layout) {
  return layout && Array.isArray(layout.cards) ? layout.cards : [];
}

// Adds a place and its card. A weather card with no place (a new install) takes it first.
// Returns false when the place is already in the list.
export function add(found) {
  const all = list();
  if (all.some((p) => same(p, found))) return false;
  const place = { ...found, id: store.newId("pl-") };
  save([...all, place]);
  const layout = store.get("layout");
  const cards = cardsOf(layout);
  const free = cards.find((c) => c && c.type === "weather" && !(c.config && c.config.placeId && list().some((p) => p.id === c.config.placeId)));
  if (free) {
    free.config = { ...(free.config || {}), placeId: place.id };
  } else {
    let at = -1;
    cards.forEach((c, i) => { if (c && c.type === "weather") at = i; });
    const card = { cid: store.newId("c-wx-"), pieceId: null, type: "weather", collapsed: false, size: "full", span: 1, config: { placeId: place.id } };
    cards.splice(at + 1, 0, card);
  }
  if (layout) store.set("layout", layout);
  return true;
}

// "My location" (lib/my-location.js) is one entry: a new position takes the old one's place. False when the position is
// already in the list.
export function addHere(found) {
  const all = list();
  if (all.some((x) => same(x, found))) return false;
  const old = all.find((x) => x.here);
  if (old) remove(old.id);
  return add({ ...found, region: "", country: "", here: true });
}

// The places a news look-up may name: never "My location".
export const towns = () => list().filter((p) => !p.here);

// A weather card and the ring keep a reading under a key that holds the rounded position. A reading of a place that is
// no longer in the list goes. Safety copies are left as they are: they hold the list of places too.
export async function sweep() {
  const [pieces, cache, { weatherKey }] = await Promise.all([import("./pieces.js"), import("./place-cache.js"), import("./weather.js")]);
  cache.prune(list().map((p) => p.id));
  const stale = (d) => Boolean(d && d.key) && !list().some((p) => weatherKey(p) === d.key);
  for (const rec of await pieces.allRecords()) {
    if (rec.type === "weather" && stale(rec.data)) await pieces.handle(rec.pid, rec.type, rec.kind).update((d) => (stale(d) ? null : d));
  }
}

// Removes a place and its card. The last weather card stays, without a place, so Home still
// shows where to add one.
export function remove(id) {
  save(list().filter((p) => p.id !== id));
  const layout = store.get("layout");
  const cards = cardsOf(layout);
  const mine = cards.filter((c) => c && c.type === "weather" && c.config && c.config.placeId === id);
  const weather = cards.filter((c) => c && c.type === "weather");
  for (const card of mine) {
    if (weather.length > 1) {
      cards.splice(cards.indexOf(card), 1);
      weather.splice(weather.indexOf(card), 1);
    } else {
      const config = { ...card.config };
      delete config.placeId;
      card.config = config;
    }
  }
  if (layout) store.set("layout", layout);
  return sweep();
}

// Moves a place one step up or down; its card moves to the same spot among the weather cards.
export function move(id, step) {
  const all = list();
  const i = all.findIndex((p) => p.id === id);
  const j = i + step;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  save(all);
  const layout = store.get("layout");
  const cards = cardsOf(layout);
  const slots = [];
  cards.forEach((c, k) => { if (c && c.type === "weather" && c.config && all.some((p) => p.id === c.config.placeId)) slots.push(k); });
  const ordered = slots.map((k) => cards[k]).sort((a, b) =>
    all.findIndex((p) => p.id === a.config.placeId) - all.findIndex((p) => p.id === b.config.placeId));
  slots.forEach((k, n) => { cards[k] = ordered[n]; });
  if (layout) store.set("layout", layout);
}
