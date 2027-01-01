// Today, ranked (ZP-TODAY-B): the one thing for Now, two for Next, the rest of the week for Later. Pure: no
// storage, no network, no clock (the caller passes `today` "YYYY-MM-DD" and `hm` "HH:MM"). Nothing is dropped
// from the person's data; Later only counts what the week still holds.
// Rule, in order of bucket (then date, then time, then title):
//   0 a timed event that starts within 90 minutes   1 a task due today or earlier (older first, no red, no label)
//   2 the rest of today's events                     3 anything dated in the next 7 days   4 tasks with no date
// tasks: { id, pid, text, due, done }. events: { date, time, allDay, title }. Tonight: a task the person moved to
// the evening waits in `evening` until 18:00 (snooze maps a task id to the date it was moved on).
const SOON_MINUTES = 90;
export const HORIZON_DAYS = 7;
const NEXT_COUNT = 2;
const EVENING = "18:00";

const minutes = (hm) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
const isHm = (s) => typeof s === "string" && /^\d{2}:\d{2}$/.test(s);
const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

function addDays(ymd, n) {
  const [y, m, d] = ymd.split("-").map(Number);
  const x = new Date(y, m - 1, d + n);
  const p = (v) => String(v).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}

export function bucket(it, today, hm) {
  if (it.kind === "event") {
    if (it.date === today) return it.time && minutes(it.time) - minutes(hm) <= SOON_MINUTES ? 0 : 2;
    return 3;
  }
  if (it.date) return it.date <= today ? 1 : 3;
  return 4;
}

// Not yet under way: dated after today, or timed later today. Such an item is not called "Now".
export function ahead(it, today, hm) {
  if (it.date > today) return true;
  return it.date === today && (it.time || it.at || "") > hm;
}

// True when every item is still to come and none is timed before `first`: only then do they come "after" it.
export function follows(items, first, today, hm) {
  const when = (it) => `${it.date} ${it.time || it.at || ""}`;
  return items.every((it) => ahead(it, today, hm) && when(it) >= when(first));
}

export function plan({ tasks, events, today, hm, snooze }) {
  const last = addDays(today, HORIZON_DAYS);
  const asleep = snooze && typeof snooze === "object" ? snooze : {};
  const items = [];
  const evening = [];
  for (const t of Array.isArray(tasks) ? tasks : []) {
    if (!t || t.done || typeof t.text !== "string" || !t.text) continue;
    const due = isDay(t.due) ? t.due : "";
    if (due > last) continue;
    (asleep[t.id] === today && hm < EVENING ? evening : items).push({ kind: "task", id: t.id, pid: t.pid, title: t.text, date: due, time: "", at: due && isHm(t.time) ? t.time : "" });
  }
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || typeof e.title !== "string" || !e.title || !isDay(e.date)) continue;
    if (e.date < today || e.date > last) continue;
    const time = !e.allDay && isHm(e.time) ? e.time : "";
    if (e.date === today && time && time < hm) continue;   // already started
    items.push({ kind: "event", id: `${e.date}|${time}|${e.title}`, title: e.title, date: e.date, time });
  }
  const key = (it) => [bucket(it, today, hm), it.date || "9999", it.time || "99:99", it.title];
  const order = (a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; };
  items.sort(order);
  evening.sort(order);
  return { now: items[0] || null, next: items.slice(1, 1 + NEXT_COUNT), later: items.slice(1 + NEXT_COUNT), evening };
}
