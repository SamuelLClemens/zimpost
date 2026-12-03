// The day log (slice 14): short notes, one mood and habit ticks per day, kept in the My days card's
// `log` piece as an append-only list of operations (cal-log.js), so nothing typed is ever lost and
// two devices can merge later. Plain words only: this is a diary, not a health record.
//   item kinds: { kind: "note", date, text } | { kind: "mood", date, mood: 1..5 }
//               { kind: "habit", name } | { kind: "tick", date, habit: "<habit id>" }
import { fold, append, emptyLog, addDays } from "./cal-log.js";

export const MOODS = [[5, "Great"], [4, "Good"], [3, "OK"], [2, "Low"], [1, "Bad"]];
export const MAX_HABITS = 8;
export const MAX_NOTE = 500;
export const moodWord = (n) => (MOODS.find((m) => m[0] === Number(n)) || [0, ""])[1];

export function newId(prefix = "dy") {
  const rnd = (typeof crypto !== "undefined" && crypto.getRandomValues)
    ? Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join("")
    : Math.random().toString(16).slice(2, 10);
  return `${prefix}-${rnd}`;
}

const valid = (log) => (log && Array.isArray(log.ops) ? log : emptyLog());
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

// Everything in the log, sorted out by kind. Ticks of a removed habit are kept but not shown.
export function read(log) {
  const items = fold(valid(log));
  const habits = items.filter((i) => i.kind === "habit" && i.name);
  const known = new Set(habits.map((h) => h.id));
  const notes = items.filter((i) => i.kind === "note" && i.date && i.text).sort(byDate);
  const moods = {};
  const ticks = {};
  for (const i of items) {
    if (i.kind === "mood" && i.date && moodWord(i.mood)) moods[i.date] = i;
    if (i.kind === "tick" && i.date && known.has(i.habit)) (ticks[i.date] = ticks[i.date] || []).push(i);
  }
  return { habits, notes, moods, ticks };
}

// The dates that have anything logged, for the month strip.
export function loggedDays(data) {
  const set = new Set(Object.keys(data.moods));
  data.notes.forEach((n) => set.add(n.date));
  Object.keys(data.ticks).forEach((d) => set.add(d));
  return set;
}

// --- Changes. Each takes the current log and returns a new one; the old one is never changed. ---
export const addNote = (log, date, text) => append(valid(log), { op: "add", id: newId(), item: { kind: "note", date, text } });
export const editNote = (log, id, text) => append(valid(log), { op: "edit", id, patch: { text } });
export const remove = (log, id) => append(valid(log), { op: "del", id });

// One mood per day: a new tap replaces it, a tap on the same mood clears it.
export function setMood(log, date, mood) {
  const cur = read(log).moods[date];
  if (cur && cur.mood === mood) return remove(log, cur.id);
  if (cur) return append(valid(log), { op: "edit", id: cur.id, patch: { mood } });
  return append(valid(log), { op: "add", id: newId(), item: { kind: "mood", date, mood } });
}

export function toggleTick(log, date, habit) {
  const cur = (read(log).ticks[date] || []).find((t) => t.habit === habit);
  if (cur) return remove(log, cur.id);
  return append(valid(log), { op: "add", id: newId(), item: { kind: "tick", date, habit } });
}

// Returns the log unchanged when the name is empty, already there or the limit is reached.
export function addHabit(log, name) {
  const clean = String(name || "").trim().slice(0, 40);
  const { habits } = read(log);
  if (!clean || habits.length >= MAX_HABITS || habits.some((h) => h.name.toLowerCase() === clean.toLowerCase())) return valid(log);
  return append(valid(log), { op: "add", id: newId("hb"), item: { kind: "habit", name: clean } });
}

// One day as calendar entries: one line for the mood and the habits done, then each note.
export function dayEntries(data, date) {
  const out = data.notes.filter((n) => n.date === date).map((n) => ({ id: n.id, date, title: n.text, kind: "note" }));
  const bits = [];
  if (data.moods[date]) bits.push(`Mood: ${moodWord(data.moods[date].mood)}`);
  const names = (data.ticks[date] || []).map((t) => (data.habits.find((h) => h.id === t.habit) || {}).name).filter(Boolean);
  if (names.length) bits.push(`Done: ${names.join(", ")}`);
  if (bits.length) out.unshift({ id: `day-${date}`, date, title: bits.join(". "), kind: "day" });
  return out;
}

// Calendar entries between two local dates (inclusive), as all-day items.
export function calendarItems(log, from, to) {
  const data = read(log);
  const days = [...loggedDays(data)].filter((d) => d >= from && d <= to).sort();
  return days.flatMap((d) => dayEntries(data, d).map((e) => ({ ...e, allDay: true, time: "", end: "", place: "" })));
}

// Every logged day as all-day ICS events. A long note keeps its full text in the description.
export function icsEvents(log) {
  const data = read(log);
  return [...loggedDays(data)].sort().flatMap((d) => dayEntries(data, d).map((e) => ({
    uid: e.id, date: d, end: addDays(d, 1), allDay: true,
    title: e.title.length > 80 ? `${e.title.slice(0, 77)}...` : e.title,
    note: e.title.length > 80 ? e.title : "", categories: "My days",
  })));
}
