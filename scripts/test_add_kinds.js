// Runs with: jsc -m scripts/test_add_kinds.js. The five kinds of the add box (MP-5a): the kind a line names, the
// spending reader, saving once on a retry, Undo, and that emptying a deleted note never touches the other notes.
import "./jsc_shims.js";
globalThis.BroadcastChannel = undefined; // an open channel would keep Node waiting at the end
const disk = {};
globalThis.localStorage = { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };

const kinds = await import("../site/js/lib/add-kinds.js");
const log = await import("../site/js/lib/cal-log.js");
const nd = await import("../site/js/lib/note-doc.js");
const safety = await import("../site/js/lib/safety-copy.js");

let failed = 0;
function eq(label, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}

// ---------- the kind of a line
const ALL = kinds.KINDS;
const kind = (text, tapped = "", live = ALL) => { const r = kinds.resolve(text, tapped, live); return [r.kind, r.body]; };
eq("buy is shopping", kind("buy milk"), ["shopping", "milk"]);
eq("Buy, capital", kind("Buy oat milk"), ["shopping", "oat milk"]);
eq("note:", kind("note: gate code 4411"), ["note", "gate code 4411"]);
eq("spent and a number", kind("spent 12 on lunch"), ["spending", "12 on lunch"]);
eq("spent without a number is a task", kind("spent ages on this"), ["task", "spent ages on this"]);
eq("words that only look alike stay tasks", [kind("buyer call")[0], kind("noted")[0], kind("buy")[0]], ["task", "task", "task"]);
eq("a dated line is a task unless Event is tapped", kind("Dentist Tuesday 3pm"), ["task", "Dentist Tuesday 3pm"]);
eq("the tapped kind wins and keeps the words", kind("buy milk", "task"), ["task", "buy milk"]);
eq("the tapped kind that matches drops the start", kind("buy milk", "shopping"), ["shopping", "milk"]);
eq("no card, no kind", kind("buy milk", "shopping", ["task"]), ["task", "buy milk"]);
eq("without a To-do card the first live kind", kind("milk", "", ["shopping", "note"]), ["shopping", "milk"]);

// ---------- spending looks back
const FRI = new Date(2027, 0, 1, 10, 0); // Friday 1 January 2027
const spend = (body, prefixed = true, home = "USD") => {
  const p = kinds.readSpend(body, { now: FRI, home, prefixed });
  return p.error ? p.error : [p.minor, p.note, p.date];
};
eq("amount and details", spend("12 on lunch"), [1200, "lunch", ""]);
eq("cents", spend("12.50 for the bus"), [1250, "the bus", ""]);
eq("yesterday", spend("12 on lunch yesterday"), [1200, "lunch", "2026-12-31"]);
eq("a weekday is the one that has been", spend("12 on lunch Thursday"), [1200, "lunch", "2026-12-31"]);
eq("today's weekday is today", spend("12 lunch Friday"), [1200, "lunch", "2027-01-01"]);
eq("last Friday is a week back", spend("12 lunch last Friday"), [1200, "lunch", "2026-12-25"]);
eq("a month and day without a year is the one before", spend("12 gifts Dec 24"), [1200, "gifts", "2026-12-24"]);
eq("3 days ago", spend("12 taxi 3 days ago"), [1200, "taxi", "2026-12-29"]);
eq("tomorrow is refused", spend("12 lunch tomorrow"), "future");
eq("no amount, Spending tapped", spend("lunch", false), "empty");
eq("one number, Spending tapped", spend("lunch 12", false), [1200, "lunch", ""]);
eq("two numbers are not guessed", spend("2 coffees 12", false), "many");
eq("a bad number", spend("1.234.5 lunch"), "amount");
eq("zero", spend("0 lunch"), "amount");
eq("the home sign", spend("$12 lunch"), [1200, "lunch", ""]);
eq("another sign is refused", spend("€12 lunch"), "currency");
eq("another currency word is refused", spend("12 euros lunch"), "currency");
eq("the home currency word goes", spend("12 dollars on lunch"), [1200, "lunch", ""]);
eq("long details are refused, never cut", spend(`12 ${"a ".repeat(60)}`), "long");
eq("a week is not a day", kinds.readSpend("12 lunch last week", { now: FRI, home: "USD", prefixed: true }).unsure, ["last"]);

// ---------- events
eq("an event ends an hour later", kinds.eventItem("Dentist", "2027-01-05", "15:00", 60).end, "16:00");
eq("and not past midnight", kinds.eventItem("Late", "2027-01-05", "23:30", 60).end, "23:59");
eq("the form's own shape", Object.keys(kinds.eventItem("D", "2027-01-05", "", 30)).sort(), ["allDay", "date", "end", "note", "place", "remind", "time", "title", "type"]);

// ---------- saving, retry, undo
const mem = {};
let stored = true; // false: the write reaches memory only
const io = {
  handle: (pid) => ({ update: async (fn) => { mem[pid] = fn(mem[pid] || null); return mem[pid]; }, read: async () => mem[pid] || null }),
  notify: () => {},
  isUnsaved: () => !stored,
};
const items = (pid) => log.fold(mem[pid] || log.emptyLog()).map((x) => x.text || x.title || x.note);

stored = false;
let done = await kinds.add("task", "p-t", { text: "Call", due: "", done: false }, "ev-1", io);
eq("memory only is not saved", done.saved, false);
stored = true;
done = await kinds.add("task", "p-t", { text: "Call", due: "", done: false }, "ev-1", io);
eq("a retry saves once", [done.saved, items("p-t")], [true, ["Call"]]);
await done.undo();
eq("Undo puts it in the bin", [items("p-t"), log.binned(mem["p-t"]).length], [[], 1]);
done = await kinds.add("task", "p-t", { text: "Typo", due: "", done: false }, "ev-2", io);
await done.retract();
eq("a replaced line leaves nothing behind", [items("p-t"), log.binned(mem["p-t"]).length], [[], 1]);

done = await kinds.add("shopping", "p-s", { text: "Milk" }, "ev-s1", io);
eq("shopping adds", items("p-s"), ["Milk"]);
done = await kinds.add("shopping", "p-s", { text: "milk" }, "ev-s2", io);
eq("already on the list", [done.already, items("p-s")], [true, ["Milk"]]);
mem["p-s"] = log.append(mem["p-s"], { op: "edit", id: "ev-s1", patch: { done: true } });
done = await kinds.add("shopping", "p-s", { text: "Milk" }, "ev-s3", io);
eq("a ticked item comes back", log.fold(mem["p-s"])[0].done, false);
await done.undo();
eq("Undo ticks it again and does not delete", [log.fold(mem["p-s"])[0].done, items("p-s")], [true, ["Milk"]]);

mem["p-n"] = nd.save(nd.emptyDoc(), "nt-old", "keep me", 0, 5);
done = await kinds.add("note", "p-n", { text: "gate code" }, "nt-new", io);
await kinds.add("note", "p-n", { text: "gate code" }, "nt-new", io);
eq("a note saves once", nd.live(mem["p-n"]).map((n) => n.text).sort(), ["gate code", "keep me"]);
await done.undo();
eq("Undo bins the note", [nd.live(mem["p-n"]).length, nd.find(mem["p-n"], "nt-new").deleted], [1, true]);

// ---------- delete for good on notes
let doc = nd.addClip(nd.save(nd.emptyDoc(), "nt-a", "stays", 0, 1), "nt-a", { id: "cl-a", type: "audio/mp4", ms: 1, created: 1, blob: "a" }, 2);
doc = nd.addClip(nd.save(doc, "nt-b", "goes", 0, 3, "fd-gone"), "nt-b", { id: "cl-b", type: "audio/mp4", ms: 1, created: 1, blob: "b" }, 4);
doc = nd.remove(doc, "nt-b", 5);
const after = nd.purge(doc, ["nt-b"], 6);
const b = nd.find(after, "nt-b");
eq("the purged note is an empty tombstone", [b.deleted, b.text, nd.isEmpty(b), "audio" in b, b.folder === undefined], [true, "", true, false, true]);
eq("the other note and its recording stay", [nd.find(after, "nt-a").text, nd.clips(nd.find(after, "nt-a")).length], ["stays", 1]);

const copies = new Map([["yesterday", { pieces: [{ pid: "p-n", type: "notes", data: doc }] }]]);
const deps = {
  store: { get: () => null },
  copies: { get: async (id) => copies.get(id) || null, put: async (c) => copies.set("yesterday", c), del: async (id) => copies.delete(id), keys: async () => [...copies.keys()] },
};
eq("forget answers", await safety.forget("p-n", ["nt-b"], deps), true);
const kept = copies.get("yesterday").pieces[0].data;
eq("a safety copy keeps every other note", [kept.notes.length, nd.find(kept, "nt-a").text, nd.clips(nd.find(kept, "nt-a")).length, nd.find(kept, "nt-b").text], [2, "stays", 1, ""]);

if (failed) { print(`${failed} failed`); throw new Error("add kinds tests failed"); }
print("all passed");
