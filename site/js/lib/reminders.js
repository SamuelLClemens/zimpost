// Reminders, ported from Mekonging and kept server-free. Everything shows in the card's "Coming up"
// list, which always works. If notifications are allowed, reminders that fall due while the app is
// open are scheduled, and any that came due while it was closed fire once on the next open.
// Reminders apply to own events only. The fired map is device state, never part of a piece.
export const LEADS = [
  [-1, "No reminder"], [0, "At the time"], [10, "10 minutes before"], [30, "30 minutes before"],
  [60, "1 hour before"], [180, "3 hours before"], [1440, "1 day before"], [2880, "2 days before"],
];
export const DEFAULT_LEAD = 60;

export function leadLabel(mins) {
  const f = LEADS.find((l) => l[0] === Number(mins));
  return f ? f[1] : "No reminder";
}

export function notifySupported() {
  return typeof window !== "undefined" && "Notification" in window;
}
export const notifyGranted = () => notifySupported() && Notification.permission === "granted";

export async function requestNotify() {
  if (!notifySupported()) return false;
  let perm = Notification.permission;
  if (perm !== "granted" && perm !== "denied") {
    try { perm = await Notification.requestPermission(); } catch (err) { perm = "denied"; }
  }
  return perm === "granted";
}

export function fire(title, body, tag) {
  if (!notifyGranted()) return;
  const plain = () => { try { new Notification(title, { body, tag }); } catch (err) { /* unavailable */ } };
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg && reg.showNotification) reg.showNotification(title, { body, tag, icon: "icons/apple-touch-icon.png" });
        else plain();
      }).catch(plain);
    } else plain();
  } catch (err) { plain(); }
}

// An entry without a time counts as 09:00, as in Mekonging.
export function eventAt(it) {
  if (!it || !it.date) return null;
  const t = typeof it.time === "string" && /^\d{2}:\d{2}$/.test(it.time) ? it.time : "09:00";
  const d = new Date(`${it.date}T${t}:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function dueAt(it) {
  if (!it || it.remind == null || Number(it.remind) < 0) return null;
  const at = eventAt(it);
  return at ? new Date(at.getTime() - Number(it.remind) * 60000) : null;
}

// Entries with a reminder whose event is within the next `days` and not long past.
export function upcoming(items, days = 7) {
  const now = Date.now();
  const out = [];
  for (const it of items) {
    if (it.remind == null || Number(it.remind) < 0) continue;
    const at = eventAt(it);
    if (!at || at.getTime() < now - 3 * 3600000 || at.getTime() > now + days * 86400000) continue;
    out.push({ item: it, eventAt: at, dueAt: dueAt(it) });
  }
  return out.sort((a, b) => a.eventAt - b.eventAt);
}

let timers = [];

// Fires what is due and schedules what is due in the next 6 hours. Safe to call again at any time.
// `device` is { get, set }; it keeps the `fired` map.
export function tick(items, device) {
  timers.forEach(clearTimeout);
  timers = [];
  const fired = { ...(device.get("fired") || {}) };
  const now = Date.now();
  const mark = (key) => { const f = { ...(device.get("fired") || {}) }; f[key] = true; device.set("fired", f); };
  const say = (it, key) => fire(`Reminder: ${it.title || "Event"}`, `${it.place ? `${it.place}, ` : ""}${it.date}${it.time ? ` ${it.time}` : ""}`, key);
  for (const it of items) {
    const due = dueAt(it);
    const at = eventAt(it);
    if (!due || !at || at.getTime() < now - 12 * 3600000) continue;
    const key = `${it.id}@${it.remind}`;
    if (fired[key]) continue;
    if (due.getTime() <= now) { say(it, key); fired[key] = true; mark(key); }
    else if (due.getTime() <= now + 6 * 3600000) {
      timers.push(setTimeout(() => {
        if (!(device.get("fired") || {})[key]) { say(it, key); mark(key); }
      }, due.getTime() - now));
    }
  }
  // Forget fired keys of events that are gone, so the map stays small.
  const live = new Set(items.map((it) => `${it.id}@${it.remind}`));
  const kept = Object.keys(fired).filter((k) => live.has(k));
  if (kept.length !== Object.keys(fired).length) {
    const next = {};
    kept.forEach((k) => { next[k] = true; });
    device.set("fired", next);
  }
}
