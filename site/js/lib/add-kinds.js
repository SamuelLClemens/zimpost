// The five kinds of the add box on Today (MP-5a): which kind a line is, what a spending line says, and how each kind
// is saved, undone and retried. Loads with quickadd-live.js, not with the app. No DOM here: tested by
// scripts/test_add_kinds.js. It adds no stored fields: every item has the shape its own card already writes.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as store from "./store.js";
import * as log from "./cal-log.js";
import * as nd from "./note-doc.js";
import * as money from "./money.js";
import * as bd from "./budget-data.js";
import * as shop from "./shopping-add.js";
import { blank } from "./cal-form.js";
import { DEFAULT_LEAD } from "./reminders.js";
import { parsePast } from "./quickadd-parse.js";

export const KINDS = ["task", "shopping", "note", "spending", "event"];
export const CARD = { task: "todo", shopping: "shopping", note: "notes", spending: "budget", event: "calendar" };
export const ICON = { task: "check", shopping: "bag", note: "note", spending: "coin", event: "calendar" };
export const NOTE_LINE = 500;
const PIECE = { task: "log", shopping: "log", note: "doc", spending: "log", event: "log" };

export const cardOf = (kind) => layout.cards().find((c) => c.type === CARD[kind] && !c.removed && !c.hidden) || null;
export const liveKinds = () => KINDS.filter((k) => cardOf(k));
export const pidOf = (card) => card.pieceId || `p-${card.cid}`;

// Only a clear start of the line names a kind: "buy ...", "note: ...", "spent 12 ...".
const PREFIX = [
  ["shopping", /^\s*buy\s+(?=\S)/i],
  ["note", /^\s*note\s*:\s*/i],
  ["spending", /^\s*spent\s+(?=\p{Sc}?\d)/iu],
];

// A tapped kind wins over the words; words name a kind only when its card is live. `body` is the line without the
// start that named the kind, else the whole line.
export function resolve(text, tapped, live) {
  const hit = PREFIX.find(([kind, re]) => live.includes(kind) && re.test(text));
  const kind = live.includes(tapped) ? tapped : hit ? hit[0] : live.includes("task") ? "task" : live[0];
  const prefixed = Boolean(hit) && hit[0] === kind;
  return { kind, prefixed, body: prefixed ? text.replace(hit[1], "") : text };
}

export function homeCurrency() {
  const card = cardOf("spending");
  const set = card && card.config && card.config.home;
  return money.isCode(set) ? set : bd.guessCurrency(typeof navigator !== "undefined" ? navigator.language : "");
}

export function reminderLead() {
  const card = cardOf("event");
  const own = card && (store.get(`device.${card.cid}`) || {}).defaultLead;
  return own == null ? DEFAULT_LEAD : own;
}

// The Budget card's categories: the built-in five and the person's own.
export async function categories(io = pieces) {
  const card = cardOf("spending");
  let data = null;
  try { data = card ? await io.handle(pidOf(card), "budget", "log").read() : null; } catch (err) { data = null; }
  return bd.allCats(bd.split(log.fold(data || log.emptyLog())).cats);
}

const SYMBOL = { "$": ["USD", "CAD", "AUD", "NZD", "HKD", "SGD", "MXN"], "€": ["EUR"], "£": ["GBP"], "₪": ["ILS"], "¥": ["JPY", "CNY"] };
const WORD = { dollar: "$", dollars: "$", euro: "€", euros: "€", pound: "£", pounds: "£", shekel: "₪", shekels: "₪", nis: "₪", yen: "¥" };
const NUMBER = /^\p{Sc}?\d[\d.,]*\p{Sc}?$/u;
const trim = (w) => w.replace(/[.,;:!?]+$/, "");

// What a spending line says, in the Budget card's home currency: { minor, cur, note, date, unsure, error }.
// `date` is "" when no day was typed. It never picks between two numbers and never converts a currency.
export function readSpend(body, { now = new Date(), home, prefixed = false }) {
  const words = body.trim().split(/\s+/).filter(Boolean);
  const first = prefixed ? words.shift() : "";
  const read = parsePast(words.join(" "), now);
  const rest = read.title.split(/\s+/).filter(Boolean);
  const out = { minor: 0, cur: home, note: "", date: read.date, unsure: read.unsure, error: "" };
  let raw = first;
  let at = 0;
  if (!prefixed) {
    const numbers = rest.filter((w) => NUMBER.test(trim(w)));
    if (numbers.length > 1) return { ...out, error: "many" };
    if (numbers.length) { at = rest.indexOf(numbers[0]); [raw] = rest.splice(at, 1); }
  }
  raw = trim(raw || "");
  if (!raw) return { ...out, note: rest.join(" "), error: "empty" };
  let symbol = (/\p{Sc}/u.exec(raw) || [""])[0];
  // A currency named beside the amount: "12 dollars", "12 EUR".
  const next = trim(rest[at] || "");
  const named = Object.prototype.hasOwnProperty.call(WORD, next.toLowerCase()) ? WORD[next.toLowerCase()] : /^\p{Sc}$/u.test(next) ? next : "";
  const code = /^[A-Z]{3}$/.test(next) && money.CURRENCIES.includes(next) ? next : "";
  if (named || code) rest.splice(at, 1);
  symbol = symbol || named;
  if ((symbol && !(SYMBOL[symbol] || []).includes(home)) || (code && code !== home)) return { ...out, error: "currency" };
  if (rest.length && /^(on|for)$/i.test(rest[0])) rest.shift();
  out.note = rest.join(" ");
  const amount = money.parseAmount(raw.replace(/\p{Sc}/gu, ""), home);
  if (!amount.minor) return { ...out, error: "amount" };
  out.minor = amount.minor;
  if (out.note.length > bd.NOTE_MAX) return { ...out, error: "long" };
  if (out.date && out.date > log.ymd(now)) return { ...out, error: "future" };
  return out;
}

// A calendar entry as the Calendar card's own form would save it.
export function eventItem(title, date, time, lead) {
  const item = { ...blank(date, "event", lead), title, time };
  if (time) {
    const [h, m] = time.split(":").map(Number);
    const end = Math.min(h * 60 + m + 60, 23 * 60 + 59);
    item.end = `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
  }
  return item;
}

export function newId(kind) {
  if (kind === "note") return nd.newId();
  return kind === "spending" ? log.newId().replace(/^ev-/, "ex-") : log.newId();
}

// Saves one item under `id`. Running it again with the same id adds nothing, so a retry cannot make a copy.
// Answers { saved, already, undo(), retract() }. `saved` is false while the write has only reached memory (the
// piece store does not throw). `undo` is the person's Undo (the item goes to the bin; a ticked shopping item that
// came back is ticked again). `retract` takes back a write that was never saved, before a changed line replaces it.
export async function add(kind, pid, value, id, io = pieces) {
  const h = io.handle(pid, CARD[kind], PIECE[kind]);
  const change = async (fn) => { await h.update(fn); io.notify(pid); };
  const onLog = (fn) => change((cur) => fn(cur || log.emptyLog()));
  let already = false;
  let made = [{ id, revived: false }];
  if (kind === "shopping") {
    const got = await shop.add([value.text], { pid, id, io });
    if (!got.ok) throw new Error("shopping");
    made = got.made;
    already = !made.length;
  } else if (kind === "note") {
    await change((cur) => nd.save(cur, id, value.text, 0));
  } else {
    await onLog((cur) => (log.fold(cur).some((x) => x.id === id) ? cur : log.append(cur, { op: "add", id, item: value })));
  }
  const back = (purge) => {
    if (kind === "note") return change((cur) => (purge ? { ...cur, notes: cur.notes.filter((n) => n.id !== id) } : nd.remove(cur, id)));
    return onLog((cur) => made.reduce((acc, m) => {
      if (m.revived) return log.append(acc, { op: "edit", id: m.id, patch: { done: true } });
      return purge ? log.purge(acc, [m.id]) : log.append(acc, { op: "del", id: m.id });
    }, cur));
  };
  return { saved: !io.isUnsaved(pid), already, made, undo: () => back(false), retract: () => back(true) };
}
