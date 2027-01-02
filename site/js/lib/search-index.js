// App search, the reading part (ZP-SEARCH1): turns what is on this phone into flat items to search.
// Local only: it reads the layout, the pieces in IndexedDB and the words of the Settings rows, and
// makes no network request. The private layers (lib/private-vault.js) are never opened, locked or not, and
// notes in the private folder are left out, as in the Notes "All" view. Secrets are never read: a Settings row that belongs to a secret is
// searched by its label only, and no calendar link or app key is touched. A piece that cannot be
// read is skipped, so one bad card never empties the search.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as registry from "./registry.js";
import * as log from "./cal-log.js";
import * as nd from "./note-doc.js";
import * as dl from "./day-log.js";
import { pageOf } from "./card-pages.js";
import { settingsRows } from "../screens/settings-index.js";

const piece = (c) => pieces.handle(c.pieceId || `p-${c.cid}`, c.type, "log");
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

async function read(c) {
  try { return await piece(c).read(); } catch (err) { return null; }
}

// Every searchable thing, as { kind, title, body, extra, page, sort, ... }. Kinds: note, event, task,
// shopping, card, setting.
export async function collect() {
  const items = [];
  // A hidden card is not drawn on any page, so its things are left out too.
  const cards = layout.cards().filter((c) => c && !c.removed && !c.hidden);
  const today = log.todayYmd();
  for (const c of cards) {
    const page = pageOf(c.type);
    if (c.type === "notes") {
      for (const n of nd.inView(await read(c), "all")) {
        items.push({ kind: "note", title: nd.title(n.text), body: clip(n.text, 4000), extra: clip([...(Array.isArray(n.labels) ? n.labels : []), n.status || ""].join(" "), 200), page, cid: c.cid, id: n.id, sort: -(n.updated || 0), when: n.updated || 0 });
      }
    } else if (c.type === "mycal") {
      // My days is a day log: only its written notes are searched, never moods, ticks or habit names.
      for (const n of dl.read(await read(c)).notes) {
        items.push({ kind: "note", title: clip(n.text, 200), body: "", page, cid: c.cid, id: n.id, card: c.type, date: n.date, sort: -(Date.parse(n.date) || 0) });
      }
    } else if (c.type === "calendar") {
      const data = await read(c);
      for (const e of log.fold(data && Array.isArray(data.ops) ? data : log.emptyLog())) {
        // Upcoming first, soonest first; then the past, newest first (the order of a calendar's own search).
        const date = String(e.date || "");
        const sort = date >= today ? Date.parse(date) || 0 : 1e13 - (Date.parse(date) || 0);
        items.push({ kind: "event", title: clip(e.title || e.text, 200), body: clip([e.place, e.note].filter(Boolean).join(" "), 2000), page, cid: c.cid, id: e.id, sort, date, time: e.time || "", allDay: !!e.allDay, past: date < today });
      }
    } else if (c.type === "todo" || c.type === "shopping") {
      const data = await read(c);
      for (const t of log.fold(data && Array.isArray(data.ops) ? data : log.emptyLog())) {
        items.push({ kind: c.type === "todo" ? "task" : "shopping", title: clip(t.text, 200), body: clip(t.promise && t.promise.who, 60), page, cid: c.cid, id: t.id, sort: t.done ? 1 : 0, done: !!t.done, due: t.due || "", time: t.time || "" });
      }
    }
  }
  // The cards themselves, by their own name, once per type that is on the phone (an unknown type is skipped).
  const types = [...new Set(cards.map((c) => c.type).filter((x) => registry.known(x)))];
  const mans = await Promise.all(types.map((x) => registry.load(x).then((m) => m.manifest, () => null)));
  mans.forEach((m, i) => { if (m && m.title) items.push({ kind: "card", title: m.title, body: "", page: pageOf(types[i]), cid: cards.find((c) => c.type === types[i]).cid, sort: 0 }); });
  for (const r of settingsRows()) items.push({ kind: "setting", title: r.label, body: "", page: "/settings", sort: 0 });
  return items;
}
