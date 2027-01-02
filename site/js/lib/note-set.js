// Notes extras (MP-5c), loaded with the Notes card only: labels (up to 5 a note), a status, and the comedy set
// list. All additive on the Notes `doc` piece (schema stays 1): `note.labels: [string]`, `note.status`, and
// `doc.set: [ { id, min? } ]` (ordered note ids). An older copy of the app ignores these fields and keeps them.
// Pure: no page access, no storage. Every change returns a new doc, or the same one when there is nothing to do.
import * as nd from "./note-doc.js";
import { esc } from "./dom.js";

const STATUSES = [["idea", "Idea"], ["working", "Working"], ["ready", "Ready"]];
const MAX_LABELS = 5;
const LABEL_LENGTH = 24;
const MAX_MINUTES = 600;
export const COMEDY = "fd-comedy";

const labelsOf = (n) => (n && Array.isArray(n.labels) ? n.labels.filter((x) => typeof x === "string") : []);
const statusName = (id) => (STATUSES.find((s) => s[0] === id) || ["", ""])[1];

// "a, b" as typed to at most five different labels.
function parseLabels(text) {
  const seen = new Map();
  for (const part of String(text || "").split(",")) {
    const label = part.trim().slice(0, LABEL_LENGTH).trim();
    if (label && !seen.has(label.toLowerCase())) seen.set(label.toLowerCase(), label);
  }
  return [...seen.values()].slice(0, MAX_LABELS);
}

// What to say when typed labels will not all be saved as typed; "" when they will.
export function labelWarning(text) {
  const parts = String(text || "").split(",").map((x) => x.trim()).filter(Boolean);
  const kept = parseLabels(text).map((x) => x.toLowerCase());
  const lost = [...new Set(parts.filter((x) => !kept.includes(x.toLowerCase())))];
  if (!lost.length) return "";
  return `Only ${MAX_LABELS} labels of up to ${LABEL_LENGTH} letters are saved. Not saved as typed: ${lost.join(", ")}.`;
}

// Status and labels (a field left out stays as it is). They can come before any text, so the note is made when it
// has one of them. No revision bump: the revision guards the text only, and these are written while text is typed.
export function setMeta(doc, id, { status, labels }, folder = "", now = Date.now()) {
  const d = doc && Array.isArray(doc.notes) ? doc : nd.emptyDoc();
  const n = nd.find(d, id);
  if (n && n.deleted) return d;
  const base = n || { id, text: "", rev: 1, created: now, updated: now, ...(folder ? { folder } : {}) };
  const next = { ...base };
  const to = statusName(status) ? status : "";
  if (status !== undefined && (base.status || "") !== to) next.status = to;
  const list = parseLabels(labels);
  if (labels !== undefined && JSON.stringify(labelsOf(base)) !== JSON.stringify(list)) next.labels = list;
  if (next.status === base.status && next.labels === base.labels) return d;
  if (!n) return { ...d, notes: [...d.notes, next] };
  return { ...d, notes: d.notes.map((x) => (x.id === id ? { ...next, updated: now } : x)) };
}

export function allLabels(notes) {
  const seen = new Map();
  for (const n of notes) for (const l of labelsOf(n)) if (!seen.has(l.toLowerCase())) seen.set(l.toLowerCase(), l);
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export function filter(notes, { status = "", label = "" } = {}) {
  const want = label.toLowerCase();
  return notes.filter((n) => (!status || n.status === status) && (!want || labelsOf(n).some((l) => l.toLowerCase() === want)));
}

// ---------- the set list (Comedy folder only)
const entries = (doc) => (doc && Array.isArray(doc.set) ? doc.set.filter((e) => e && typeof e.id === "string") : []);

// The bits as shown, in order. A deleted or moved note is left out but keeps its place, so a restore brings it back.
export function items(doc) {
  const live = new Map(nd.inView(doc, COMEDY).map((n) => [n.id, n]));
  const out = [];
  for (const e of entries(doc)) {
    const note = live.get(e.id);
    if (!note) continue;
    live.delete(e.id);
    out.push({ id: e.id, min: e.min, note });
  }
  return out;
}

export function addToSet(doc, id) {
  if (!nd.inView(doc, COMEDY).some((n) => n.id === id) || entries(doc).some((e) => e.id === id)) return doc;
  return { ...doc, set: [...entries(doc), { id }] };
}

export function dropFromSet(doc, id) {
  if (!entries(doc).some((e) => e.id === id)) return doc;
  return { ...doc, set: entries(doc).filter((e) => e.id !== id) };
}

// One step up (-1) or down (1) among the bits that are shown.
export function moveInSet(doc, id, step) {
  const shown = items(doc).map((x) => x.id);
  const other = shown[shown.indexOf(id) + step];
  if (!shown.includes(id) || !other) return doc;
  const set = entries(doc).slice();
  const a = set.findIndex((e) => e.id === id);
  const b = set.findIndex((e) => e.id === other);
  [set[a], set[b]] = [set[b], set[a]];
  return { ...doc, set };
}

const minutesOf = (value) => {
  const text = String(value).trim().replace(",", ".");
  return { text, min: Math.round(Number(text) * 10) / 10 };
};

// What to say when typed minutes cannot be saved; "" when they can.
export function minutesWarning(value) {
  const { text, min } = minutesOf(value);
  return !text || (min > 0 && min <= MAX_MINUTES) ? "" : `${text} is not saved: minutes go from 0.1 to ${MAX_MINUTES}.`;
}

// Empty takes the minutes off; anything that is not a number from 0.1 to 600 changes nothing.
export function setMinutes(doc, id, value) {
  const { text, min } = minutesOf(value);
  if (minutesWarning(value)) return doc;
  if (!entries(doc).some((e) => e.id === id)) return doc;
  return { ...doc, set: entries(doc).map((e) => {
    if (e.id !== id) return e;
    const { min: old, ...rest } = e;
    return text ? { ...rest, min } : rest;
  }) };
}

export const total = (doc) => Math.round(items(doc).reduce((sum, x) => sum + (Number(x.min) || 0), 0) * 10) / 10;
export const totalText = (doc) => (total(doc) ? `Total: ${total(doc)} min` : "");
const name = (n) => (n.text.trim() ? nd.title(n.text) : "Voice note");

export function setText(doc) {
  const rows = items(doc).map((x, i) => `${i + 1}. ${name(x.note)}${x.min ? ` (${x.min} min)` : ""}`);
  return ["Set list", "", ...rows, ...(total(doc) ? ["", totalText(doc)] : [])].join("\n") + "\n";
}

// ---------- markup
const option = (value, text, now) => `<option value="${esc(value)}"${value === now ? " selected" : ""}>${esc(text)}</option>`;

export function tagsHtml(n) {
  const tags = [...(statusName(n.status) ? [statusName(n.status)] : []), ...labelsOf(n)];
  return tags.length ? `<span class="nts-tags">${tags.map((x) => `<span class="nts-tag" dir="auto">${esc(x)}</span>`).join("")}</span>` : "";
}

export function metaHtml(n, uid) {
  return `<div class="nts-meta"><label class="nts-fsel">Status <select class="nts-state">${option("", "None", (n && n.status) || "")}${STATUSES.map(([v, w]) => option(v, w, n && n.status)).join("")}</select></label>
    <label class="nts-lab" for="${uid}-l">Labels, up to ${MAX_LABELS}, with commas between</label>
    <input id="${uid}-l" class="nts-labels" type="text" autocomplete="off" value="${esc(labelsOf(n).join(", "))}"></div>`;
}

export function filterHtml(notes, now) {
  const labels = allLabels(notes);
  const state = notes.some((n) => statusName(n.status)) || now.status;
  if (!state && !labels.length) return "";
  const a = state ? `<label class="nts-fsel">Status <select data-filter="status">${option("", "All", now.status)}${STATUSES.map(([v, w]) => option(v, w, now.status)).join("")}</select></label>` : "";
  const b = labels.length ? `<label class="nts-fsel">Label <select data-filter="label">${option("", "All", now.label)}${labels.map((l) => option(l, l, now.label)).join("")}</select></label>` : "";
  return `<div class="nts-filter">${a}${b}</div>`;
}

export function setHtml(doc, uid) {
  const list = items(doc);
  const rows = list.map((x, i) => {
    const title = esc(name(x.note));
    const id = esc(x.id);
    const btn = (act, text, label, off) => `<button class="btn-quiet" type="button" data-act="${act}" data-id="${id}" aria-label="${label} ${title}"${off ? " disabled" : ""}>${text}</button>`;
    return `<li class="nts-bit"><span class="nts-bit-t" dir="auto">${i + 1}. ${title}</span>
      <label class="nts-bit-m">Minutes <input class="nts-min" data-id="${id}" type="text" inputmode="decimal" maxlength="5" autocomplete="off" value="${x.min ? esc(String(x.min)) : ""}" aria-label="Minutes for ${title}"></label>
      ${btn("setup", "Up", "Move up", i === 0)}${btn("setdown", "Down", "Move down", i === list.length - 1)}${btn("setdrop", "Remove", "Take out of the set list", false)}</li>`;
  }).join("");
  const inSet = new Set(list.map((x) => x.id));
  const rest = nd.inView(doc, COMEDY).filter((n) => !inSet.has(n.id));
  const add = rest.length ? `<label class="nts-fsel" for="${uid}-s">Add to the set list <select id="${uid}-s" data-set-add>${option("", "Choose a bit", "")}${rest.map((n) => option(n.id, name(n), "")).join("")}</select></label>` : "";
  return `<section class="nts-set" aria-label="Set list"><h3 class="nts-set-h">Set list</h3>
    ${rows ? `<ol class="nts-bits">${rows}</ol>` : '<p class="hint">No bits in the set list yet.</p>'}
    <p class="hint nts-minwarn" role="status"></p><p class="hint nts-total" data-no-units>${esc(totalText(doc))}</p>${add}
    ${rows ? '<button class="btn-quiet" type="button" data-act="setexport">Export set list</button>' : ""}</section>`;
}
