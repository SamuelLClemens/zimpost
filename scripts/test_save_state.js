// Run with: jsc -m scripts/test_save_state.js (no Node on this machine).
// Forces a throwing localStorage: the failure must be reported, the data kept, the write retried.
import "./jsc_strings.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a)); } };

const disk = {};
let mode = "full";   // "full" | "blocked" | "ok"
globalThis.localStorage = {
  getItem: (k) => (k in disk ? disk[k] : null),
  setItem: (k, v) => {
    if (mode === "full") { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; }
    if (mode === "blocked") throw new Error("SecurityError");
    disk[k] = String(v);
  },
};

// Pretend to be a page so retries are scheduled; timers are stubbed (jsc runs timers at once) and the test drives retries.
globalThis.document = {};
const timers = [];
globalThis.setTimeout = (fn, ms) => { timers.push(ms); return timers.length; };
globalThis.clearTimeout = () => {};

const ss = await import("../site/js/lib/save-state.js");
const store = await import("../site/js/lib/store.js");
const seen = [];
ss.onChange((m) => seen.push(m));

// Startup (migratePlaces) already failed to write: the bar is pending.
eq(ss.isPending(), true, "pending after failed first write");
eq(ss.message(), "Not saved, storage full", "plain words");

store.set("note", "typed text");
eq(store.get("note"), "typed text", "value kept in memory after failed write");
eq(ss.isPending(), true, "still pending");
eq("myday.store" in disk, false, "nothing reached disk yet");

await ss.retryAll();
eq(ss.isPending(), true, "retry while still full keeps the bar");

mode = "blocked";
await ss.retryAll();
eq(ss.message(), "Not saved, storage blocked", "blocked reason");

mode = "ok";
await ss.retryAll();
eq(ss.isPending(), false, "cleared after a successful retry");
eq(ss.message(), "", "no message when saved");
eq(JSON.parse(disk["myday.store"]).note, "typed text", "queued write reached disk intact");
eq(seen[seen.length - 1], "", "listener told the bar to hide");

mode = "full";
store.set("note", "second");
eq(ss.isPending(), true, "a new failure shows the bar again");
mode = "ok";
store.set("other", 1);
eq(ss.isPending(), false, "a plain successful set also clears it");
eq(JSON.parse(disk["myday.store"]).note, "second", "latest value saved");

eq(timers[0], 4000, "first retry is scheduled after 4 s");
print(bad ? bad + " FAILED" : "save state: all ok");
