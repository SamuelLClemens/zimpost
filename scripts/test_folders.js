// Runs with: jsc -m scripts/test_folders.js. Pure helpers for Notes folders (additive, schema stays 1).
import * as nd from "../site/js/lib/note-doc.js";

let d = nd.save(nd.emptyDoc(), "nt-a", "plain", 0, 10);
d = nd.save(d, "nt-b", "joke", 0, 20, "fd-comedy");
d = nd.save(d, "nt-c", "will is in the drawer", 0, 30, "fd-gone");
const oldDoc = { schema: 1, notes: [{ id: "nt-old", text: "old", rev: 1, created: 1, updated: 1 }] };
const withNew = nd.addFolder(d, "  Trips  ", 40);
const trip = nd.folders(withNew).find((f) => f.name === "Trips");
const moved = nd.moveNote(withNew, "nt-a", trip.id, 50);
const gone = nd.removeFolder(moved, trip.id, 60);
const clipDoc = nd.addClip(nd.emptyDoc(), "nt-v", { id: "cl-1", type: "audio/mp4", ms: 1, created: 1, blob: "b" }, 5, "fd-comedy");
const checks = [
  ["two presets always exist", nd.folders(nd.emptyDoc()).map((f) => f.name).join() === "Comedy,If I am gone"],
  ["an old doc without folders still works", nd.live(oldDoc).length === 1 && nd.folders(oldDoc).length === 2 && nd.inView(oldDoc, "").length === 1],
  ["a new note keeps its folder", nd.find(d, "nt-b").folder === "fd-comedy"],
  ["all view leaves the private folder out", nd.inView(d, "all").map((n) => n.id).sort().join() === "nt-a,nt-b"],
  ["private folder shows when opened", nd.inView(d, "fd-gone").length === 1],
  ["unfiled view", nd.inView(d, "").map((n) => n.id).join() === "nt-a"],
  ["add folder trims and keeps schema 1", !!trip && withNew.schema === 1],
  ["duplicate or blank names are refused", nd.folders(nd.addFolder(withNew, "trips")).length === 3 && nd.folders(nd.addFolder(withNew, "  ")).length === 3 && nd.folders(nd.addFolder(withNew, "comedy")).length === 3],
  ["move changes folder and bumps rev", nd.find(moved, "nt-a").folder === trip.id && nd.find(moved, "nt-a").rev === 2],
  ["move to an unknown folder files it as unfiled", (nd.find(nd.moveNote(d, "nt-b", "fd-nope"), "nt-b").folder || "") === ""],
  ["removing a folder keeps every note", nd.live(gone).length === 3 && (nd.find(gone, "nt-a").folder || "") === "" && !nd.folders(gone).some((f) => f.id === trip.id)],
  ["presets cannot be removed", nd.folders(nd.removeFolder(d, "fd-comedy")).length === 2],
  ["a voice-only note can start in a folder", nd.find(clipDoc, "nt-v").folder === "fd-comedy"],
  ["saving text keeps the folder", nd.find(nd.save(d, "nt-b", "joke 2", 1, 99), "nt-b").folder === "fd-comedy"],
  ["export of all leaves the private folder out", !nd.toMarkdown(d, 1).includes("drawer") && nd.toMarkdown(d, 1, "fd-gone").includes("drawer")],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
