// Run with: jsc -m scripts/test_reminders.js (Node in CI). ZP2-8: reminders.js with fake Notification,
// service worker registration, clock and timers. Dates are built in local time, as the module reads them.
import "./jsc_shims.js";
let bad = 0;
const eq = (a, b, n) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print("FAIL " + n + ": " + JSON.stringify(a) + " want " + JSON.stringify(b)); } else print("ok  " + n); };
const ok = (c, n) => { if (!c) { bad++; print("FAIL " + n); } else print("ok  " + n); };
const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });

// ---- fakes
let NOW = new Date(2026, 11, 20, 12, 0, 0).getTime(); // local 2026-12-20 12:00
const realNow = Date.now;
Date.now = () => NOW;
const timers = new Map();
let nextTimer = 1;
def("setTimeout", (fn, ms) => { timers.set(nextTimer, { fn, at: NOW + ms }); return nextTimer++; });
def("clearTimeout", (id) => { timers.delete(id); });
const advance = (ms) => {
  NOW += ms;
  for (const [id, t] of [...timers]) if (t.at <= NOW) { timers.delete(id); t.fn(); }
};
const shown = [];
let permission = "granted";
let askAnswer = "granted";
let askThrows = false;
class FakeNotification {
  constructor(title, opts) { shown.push({ via: "plain", title, ...opts }); }
  static get permission() { return permission; }
  static async requestPermission() { if (askThrows) throw new Error("blocked"); permission = askAnswer; return askAnswer; }
}
def("Notification", FakeNotification);
def("window", { Notification: FakeNotification });
let reg = null;
def("navigator", { serviceWorker: { getRegistration: () => Promise.resolve(reg) } });
const settle = async () => { for (let i = 0; i < 10; i++) await null; };

const r = await import("../site/js/lib/reminders.js");
const mkDevice = (start = {}) => { const m = { ...start }; return { m, get: (k) => m[k], set: (k, v) => { m[k] = v; } }; };
const local = (d, h, mi) => new Date(2026, 11, d, h, mi, 0);
const iso = (d) => `2026-12-${String(d).padStart(2, "0")}`;

// ---- labels and lead options
eq([r.leadLabel(60), r.leadLabel("30"), r.leadLabel(7), r.leadLabel(-1)], ["1 hour before", "30 minutes before", "No reminder", "No reminder"], "leadLabel known, text, unknown, none");

// ---- upcoming
const items = [
  { id: "a", date: iso(20), time: "14:00", remind: 60 },      // 2 h ahead
  { id: "b", date: iso(20), time: "10:00", remind: 0 },       // 2 h past (kept: within 3 h)
  { id: "c", date: iso(20), time: "08:00", remind: 0 },       // 4 h past (dropped)
  { id: "d", date: iso(28), time: "10:00", remind: 0 },       // 8 days (dropped at 7)
  { id: "e", date: iso(21), remind: -1 },                     // no reminder
  { id: "f", date: iso(21) },                                 // remind missing
  { id: "g", date: "not-a-date", time: "10:00", remind: 0 },  // unreadable date
  { id: "h", date: iso(21), remind: 60 },                     // no time counts as 09:00
];
const up = r.upcoming(items);
eq(up.map((x) => x.item.id), ["b", "a", "h"], "upcoming keeps the window and sorts by event time");
eq(up[2].eventAt.getTime(), local(21, 9, 0).getTime(), "an entry without a time is 09:00 local");
eq(up[2].dueAt.getTime(), local(21, 8, 0).getTime(), "due time is event minus lead");
eq(r.upcoming([{ id: "z", date: iso(27), time: "10:00", remind: 0 }], 10).length, 1, "wider window accepted");
eq(r.upcoming([{ id: "z", date: iso(21), time: "9am", remind: 0 }]).length, 1, "a time not in HH:MM form falls back to 09:00");
eq(r.upcoming([{ id: "z", date: iso(21), time: "25:99", remind: 0 }]).length, 0, "an impossible time is skipped, not thrown");

// ---- permission
permission = "denied";
ok(!(await r.requestNotify()), "denied stays denied without asking");
ok(!r.notifyGranted(), "notifyGranted false when denied");
permission = "default"; askAnswer = "granted";
ok(await r.requestNotify(), "default then granted");
permission = "default"; askAnswer = "denied";
ok(!(await r.requestNotify()), "default then denied");
permission = "default"; askThrows = true;
ok(!(await r.requestNotify()), "a throwing request counts as denied");
askThrows = false;
permission = "denied";
shown.length = 0;
r.fire("T", "B", "k");
await settle();
eq(shown.length, 0, "fire does nothing when permission is denied");
const saveWindow = globalThis.window;
def("window", {});
ok(!r.notifySupported(), "unsupported browser reported");
ok(!(await r.requestNotify()), "request on an unsupported browser is false");
def("window", saveWindow);

// ---- fire paths
permission = "granted";
reg = { showNotification: (title, o) => { shown.push({ via: "sw", title, ...o }); return Promise.resolve(); } };
r.fire("T1", "B1", "k1");
await settle();
eq(shown.map((s) => s.via + ":" + s.title + ":" + s.tag), ["sw:T1:k1"], "fire uses the service worker registration");
shown.length = 0;
reg = null;
r.fire("T2", "B2", "k2");
await settle();
eq(shown.map((s) => s.via), ["plain"], "no registration falls back to a plain notification");
shown.length = 0;
def("navigator", { serviceWorker: { getRegistration: () => Promise.reject(new Error("x")) } });
r.fire("T3", "B3", "k3");
await settle();
eq(shown.map((s) => s.via), ["plain"], "a rejected registration lookup falls back");
def("navigator", { serviceWorker: { getRegistration: () => Promise.resolve(reg) } });
shown.length = 0;

// ---- tick: due now, future inside 6 h, outside 6 h, past due, snooze, forgetting
const title = () => shown.map((s) => s.title);
let dev = mkDevice();
reg = { showNotification: (t, o) => { shown.push({ via: "sw", title: t, ...o }); return Promise.resolve(); } };
r.tick([
  { id: "now", title: "Past due", date: iso(20), time: "12:30", remind: 60, place: "Hall" },   // due 11:30, event in 30 min: fires at once
  { id: "soon", title: "Soon", date: iso(20), time: "15:00", remind: 0 },                      // due in 3 h: timer
  { id: "far", title: "Far", date: iso(21), time: "20:00", remind: 0 },                        // due in 32 h: nothing
  { id: "old", title: "Old", date: iso(19), time: "20:00", remind: 0 },                        // event over 12 h ago: ignored
  { id: "off", title: "Off", date: iso(20), time: "12:00", remind: -1 },
], dev);
await settle();
eq(title(), ["Reminder: Past due"], "past-due reminder fires once at once");
eq(shown[0].body, "Hall, " + iso(20) + " 12:30", "body holds place, date and time");
eq(Object.keys(dev.m.fired), ["now@60"], "fired map records the key");
eq(timers.size, 1, "one timer for the reminder due within 6 hours");
advance(3 * 3600000 + 1000);
await settle();
eq(title(), ["Reminder: Past due", "Reminder: Soon"], "timer fires the later reminder");
eq(Object.keys(dev.m.fired).sort(), ["now@60", "soon@0"], "timer marks it fired");

// Calling tick again never repeats a fired reminder.
shown.length = 0;
const same = [{ id: "now", title: "Past due", date: iso(20), time: "12:30", remind: 60 }];
r.tick(same, dev);
await settle();
eq(shown.length, 0, "a fired reminder does not fire again on the next tick");

// Snooze: editing the lead gives a new key, so the reminder is eligible again; the old key is forgotten.
r.tick([{ id: "now", title: "Past due", date: iso(20), time: "12:30", remind: 10 }], dev);
await settle();
eq(title(), ["Reminder: Past due"], "a changed lead (snooze) fires again under its new key");
eq(Object.keys(dev.m.fired), ["now@10"], "keys of replaced or removed entries are forgotten");

// Timer that is replaced by a later tick never fires.
NOW = new Date(2026, 11, 20, 12, 0, 0).getTime();
shown.length = 0;
dev = mkDevice();
r.tick([{ id: "t1", title: "Timed", date: iso(20), time: "16:00", remind: 0 }], dev);
ok(timers.size === 1, "timer set");
r.tick([], dev);
eq(timers.size, 0, "a new tick clears the old timers");
advance(5 * 3600000);
await settle();
eq(shown.length, 0, "a cleared timer never fires");

// A timer whose key was marked fired elsewhere in the meantime stays silent.
NOW = new Date(2026, 11, 20, 12, 0, 0).getTime();
shown.length = 0;
dev = mkDevice();
r.tick([{ id: "t2", title: "Twice", date: iso(20), time: "17:00", remind: 0 }], dev);
dev.set("fired", { "t2@0": true });
advance(5 * 3600000 + 1000);
await settle();
eq(shown.length, 0, "a timer skips a reminder already marked fired");

// Permission denied: tick still records nothing visible and does not throw.
permission = "denied";
shown.length = 0;
dev = mkDevice();
let threw = false;
try { r.tick([{ id: "p", title: "Denied", date: iso(20), time: "12:10", remind: 30 }], dev); await settle(); } catch (e) { threw = true; }
ok(!threw, "tick does not throw when permission is denied");
eq(shown.length, 0, "no notification when permission is denied");
r.tick([], dev);

Date.now = realNow;
print(bad === 0 ? "test_reminders: all passed" : bad + " FAILED");
if (bad) throw new Error("test_reminders failed");
quit(0);
