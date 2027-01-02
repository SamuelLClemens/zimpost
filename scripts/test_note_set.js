// Runs with: jsc -m scripts/test_note_set.js. Labels, status, set list and the 30 days of a deleted recording
// (MP-5c), with a fixed clock.
import * as nd from "../site/js/lib/note-doc.js";
import * as ns from "../site/js/lib/note-set.js";

if (typeof Blob === "undefined") globalThis.Blob = class { constructor(parts) { this.parts = parts; this.size = 1; this.type = ""; } };
globalThis.BroadcastChannel = undefined; // under Node an open channel keeps the test running
const { keepRecordings } = await import("../site/js/lib/safety-copy.js");
const DAY = 24 * 3600 * 1000;
const T = Date.UTC(2027, 0, 2, 12);
const clip = (id) => ({ id, type: "audio/mp4", ms: 5000, created: T, blob: new Blob(["x"]) });

let v = nd.addClip(nd.emptyDoc(), "nt-v", clip("cl-1"), T);
v = nd.addClip(v, "nt-v", clip("cl-2"), T);
const binned = nd.removeClip(v, "nt-v", "cl-1", T);
const note = (d) => nd.find(d, "nt-v");
const bare = ns.setMeta(nd.emptyDoc(), "nt-n", { status: "ready", labels: "x" }, "fd-comedy", T);
const typed = nd.save(bare, "nt-n", "Text", 0, T + 1);
// Opens the card once on each of `days` (days after the deletion).
const open = (doc, ...days) => days.reduce((x, n) => nd.expireClips(x, T + n * DAY), doc);
const daily = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const ids = (x) => note(x).audio.map((c) => c.id).join();
const again = nd.removeClip(binned, "nt-v", "cl-1", T + DAY);
const added = nd.addClip(binned, "nt-v", clip("cl-3"), T + DAY);
const both = nd.removeClip(binned, "nt-v", "cl-2", T);
const emptied = open(both, ...daily(1, 31));
// The clock is a year behind at the deletion, then corrected and the card opened daily.
const slow = nd.removeClip(v, "nt-v", "cl-1", T - 365 * DAY);

const dev = (data) => [{ pid: "p", type: "notes", data }];
const merged = (file, device) => keepRecordings(dev(file), dev(device))[0].data;

let d = nd.save(nd.emptyDoc(), "nt-a", "Airline food", 0, T, "fd-comedy");
d = nd.save(d, "nt-b", "Cats", 0, T + 1, "fd-comedy");
d = nd.save(d, "nt-c", "Dogs", 0, T + 2, "fd-comedy");
d = nd.save(d, "nt-p", "private", 0, T + 3, "fd-gone");
d = ns.setMeta(d, "nt-a", { labels: " travel, Food, food, , a, b, c, d" }, "", T + 4);
d = ns.setMeta(d, "nt-p", { labels: "secret" }, "", T + 4);
d = ns.setMeta(d, "nt-a", { status: "ready" }, "", T + 4);
let s = ns.addToSet(ns.addToSet(ns.addToSet(d, "nt-a"), "nt-b"), "nt-c");
s = ns.setMinutes(ns.setMinutes(s, "nt-a", "2,5"), "nt-b", "3");
const order = (x) => ns.items(x).map((i) => i.id).join();
const gone = nd.remove(s, "nt-b", T + 5);

const checks = [
  ["a deleted recording leaves the live list", nd.clips(note(binned)).map((c) => c.id).join() === "cl-2"],
  ["it can be restored", nd.binnedClips(note(binned)).length === 1],
  ["its sound is kept", note(binned).audio[0].blob === note(v).audio[0].blob],
  ["daily use: kept through day 30", ids(open(binned, ...daily(1, 30))) === "cl-1,cl-2"],
  ["daily use: gone on day 31", ids(open(binned, ...daily(1, 31))) === "cl-2"],
  ["one reading 31 days ahead removes nothing", ids(open(binned, 31)) === "cl-1,cl-2"],
  ["nor do many openings on that wrong day", ids(open(binned, 400, 400, 400)) === "cl-1,cl-2"],
  ["a clock put forward and back counts no days", ids(open(binned, 400, 0, 400, 0, 400)) === "cl-1,cl-2"],
  ["deleted under a year-behind clock: kept once corrected", ids(open(slow, 0)) === "cl-1,cl-2" && ids(open(slow, ...daily(0, 29))) === "cl-1,cl-2"],
  ["and gone only after 31 days of use", ids(open(slow, ...daily(0, 31))) === "cl-2"],
  ["a rare visitor keeps it", ids(open(binned, 40, 80, 120, 160)) === "cl-1,cl-2"],
  ["a second opening the same day writes nothing", ((o) => o === nd.expireClips(o, T + DAY))(open(binned, 1))],
  ["a sighting bumps no revision", note(open(binned, 1)).rev === note(binned).rev],
  ["restore brings it back", nd.clips(note(nd.restoreClip(binned, "nt-v", "cl-1", T))).length === 2 && !("deletedAt" in note(nd.restoreClip(binned, "nt-v", "cl-1", T)).audio[0]) && !("seenDays" in note(nd.restoreClip(binned, "nt-v", "cl-1", T)).audio[0])],
  ["deleting twice keeps the first date", note(again).audio[0].deletedAt === T],
  ["a new recording keeps the deleted one", note(added).audio.length === 3],
  ["a note with only deleted recordings is not empty", !nd.isEmpty(note(both))],
  ["once they expire it leaves a tombstone", note(emptied).deleted === true && note(emptied).audio.length === 0],
  ["export counts live recordings only", nd.toMarkdown(binned, T).includes("1 voice note stay")],
  ["restore: deleted on the phone, live in the file: live", !merged(v, binned).notes[0].audio[0].deletedAt],
  ["restore: live on the phone, deleted in the file: live", !merged(binned, v).notes[0].audio[0].deletedAt],
  ["restore: deleted on both stays deleted", merged(binned, binned).notes[0].audio[0].deletedAt === T],
  ["restore: a file without it keeps the deleted one", merged(nd.emptyDoc(), binned).notes[0].audio[0].deletedAt === T],
  ["restore keeps the set list and labels", merged(s, v).set.length === 3 && merged(s, v).notes[0].labels.length === 5],
  ["seven labels are not saved silently", ns.labelWarning("a,b,c,d,e,f,g").includes("f, g") && ns.labelWarning("a, b, A") === ""],
  ["five labels, no repeats", nd.find(d, "nt-a").labels.join() === "travel,Food,a,b,c"],
  ["unknown status is none", nd.find(ns.setMeta(d, "nt-a", { status: "done" }), "nt-a").status === ""],
  ["labels and status make a note that has no text yet", !nd.isEmpty(nd.find(bare, "nt-n")) && nd.find(bare, "nt-n").folder === "fd-comedy"],
  ["typing its text then keeps them and makes no copy", typed.notes.length === 1 && typed.notes[0].labels[0] === "x" && typed.notes[0].status === "ready"],
  ["nothing chosen makes no note", ns.setMeta(nd.emptyDoc(), "nt-n", { status: "", labels: " , " }).notes.length === 0],
  ["a label change bumps no revision", nd.find(ns.setMeta(typed, "nt-n", { labels: "y" }), "nt-n").rev === typed.notes[0].rev],
  ["700 minutes is said and changes nothing", ns.minutesWarning("700").includes("700 is not saved") && ns.minutesWarning("600") === "" && ns.minutesWarning("") === ""],
  ["private labels stay out of All", !ns.allLabels(nd.inView(d, "all")).includes("secret")],
  ["filter by status or label", ns.filter(nd.inView(d, "all"), { status: "ready" }).length === 1 && ns.filter(nd.inView(d, "all"), { label: "FOOD" }).length === 1],
  ["saving text keeps labels and status", nd.find(nd.save(d, "nt-a", "new", 3, T), "nt-a").status === "ready" && nd.find(nd.save(d, "nt-a", "new", 3, T), "nt-a").labels.length === 5],
  ["export carries labels and status", nd.toMarkdown(d, T).includes("Labels: travel, Food, a, b, c") && nd.toMarkdown(d, T).includes("Status: ready")],
  ["only comedy notes join the set", ns.addToSet(s, "nt-p") === s && ns.addToSet(s, "nt-a") === s],
  ["minutes and total", ns.total(s) === 5.5 && ns.setMinutes(s, "nt-a", "abc") === s && ns.total(ns.setMinutes(s, "nt-a", "")) === 3],
  ["move up and down", order(ns.moveInSet(s, "nt-b", -1)) === "nt-b,nt-a,nt-c" && ns.moveInSet(s, "nt-a", -1) === s],
  ["a deleted note leaves the set", order(gone) === "nt-a,nt-c"],
  ["moving skips the hidden one", order(ns.moveInSet(gone, "nt-c", -1)) === "nt-c,nt-a"],
  ["and returns in place on restore", order(nd.restore(gone, "nt-b")) === "nt-a,nt-b,nt-c"],
  ["a removed folder or purge keeps the list", nd.purge(gone, ["nt-b"]).set.length === 3],
  ["set list as text", ns.setText(s) === "Set list\n\n1. Airline food (2.5 min)\n2. Cats (3 min)\n3. Dogs\n\nTotal: 5.5 min\n"],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
