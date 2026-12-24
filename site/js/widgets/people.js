// People and birthdays card (E6). A typed list of people with a birthday and a note, and the next
// birthdays first. Everything lives in this card's `doc` piece on this device: personal data at the
// private level, never in the repo, never sent anywhere (no network). Touches only host and ctx.
import { esc } from "../lib/dom.js";

export const manifest = {
  id: "people",
  title: "People",
  icon: "people",
  group: "home",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: true, config: {} },
  configFields: [],
  data: "doc",
  refresh: { visible: false },
  sharing: "private",
};

const MAX_PEOPLE = 200;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
let seq = 0;

const daysIn = (m, y) => new Date(y, m, 0).getDate();

function normalise(raw) {
  const list = raw && Array.isArray(raw.people) ? raw.people : [];
  const people = list.filter((p) => p && typeof p.id === "string" && typeof p.name === "string"
    && p.month >= 1 && p.month <= 12 && p.day >= 1 && p.day <= 31)
    .map((p) => ({ id: p.id, name: p.name, month: p.month | 0, day: p.day | 0, year: p.year > 0 ? p.year | 0 : 0, note: typeof p.note === "string" ? p.note : "" }));
  return { schema: 1, people };
}

// Whole days from `now` (local date) to the next occurrence. 29 February falls on 28 February in
// a year without one, so the person is never skipped.
function daysUntil(p, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = (y) => new Date(y, p.month - 1, Math.min(p.day, daysIn(p.month, y)));
  let next = at(today.getFullYear());
  if (next < today) next = at(today.getFullYear() + 1);
  return Math.round((next - today) / 86400000);
}

function ageTurning(p, now = new Date()) {
  if (!p.year) return null;
  const n = daysUntil(p, now);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  return d.getFullYear() - p.year;
}

function sorted(people, now = new Date()) {
  return people.map((p) => ({ p, n: daysUntil(p, now) })).sort((a, b) => (a.n - b.n) || a.p.name.localeCompare(b.p.name));
}

const when = (n) => (n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`);

export async function render(host, ctx) {
  const uid = `ppl-${++seq}`;
  let doc = normalise(await ctx.piece.read());
  let editing = "";
  let confirming = "";
  let fresh = false;
  let note = "";
  host.innerHTML = '<div class="ppl"></div>';
  const root = host.firstChild;

  const change = async (fn) => {
    try {
      doc = normalise(await ctx.piece.update((cur) => fn(normalise(cur))));
      note = "";
      return true;
    } catch (err) {
      note = "Not saved. Check the phone's storage and try again.";
      return false;
    }
  };

  function paint() {
    const keep = {};
    if (!fresh) for (const el of root.querySelectorAll("[data-f]")) keep[el.dataset.f] = el.value;
    fresh = false;
    const rows = sorted(doc.people);
    const editP = doc.people.find((p) => p.id === editing);
    const v = (k, d = "") => (k in keep ? keep[k] : d);
    const months = MONTHS.map((m, i) => `<option value="${i + 1}"${String(i + 1) === String(v("month", editP ? editP.month : "")) ? " selected" : ""}>${m}</option>`).join("");
    const row = ({ p, n }) => {
      const age = ageTurning(p);
      return `<li class="ppl-row${n === 0 ? " is-today" : ""}">
        <div class="ppl-main"><strong class="ppl-name">${esc(p.name)}</strong>
        <span class="ppl-date">${p.day} ${MONTHS[p.month - 1]}${age ? `, turns ${age}` : ""}</span>
        ${p.note ? `<span class="ppl-note">${esc(p.note)}</span>` : ""}</div>
        <span class="ppl-when">${when(n)}</span>
        <span class="ppl-acts"><button class="btn-quiet" type="button" data-act="edit" data-id="${esc(p.id)}" aria-label="Edit ${esc(p.name)}">Edit</button>
        <button class="btn-quiet" type="button" data-act="del" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">${confirming === p.id ? "Tap again to remove" : "Remove"}</button></span></li>`;
    };
    const list = rows.length ? `<ul class="ppl-list">${rows.map(row).join("")}</ul>`
      : '<p class="wcard-note">No one yet. Add a name and a birthday below.</p>';
    root.innerHTML = `${list}${note ? `<p class="hint" role="alert">${esc(note)}</p>` : ""}
      <form class="ppl-form" autocomplete="off">
        <h3 class="ppl-h">${editP ? "Edit person" : "Add a person"}</h3>
        <label class="ppl-l" for="${uid}-n">Name</label>
        <input id="${uid}-n" data-f="name" type="text" maxlength="60" enterkeyhint="next">
        <div class="ppl-trio">
          <div><label class="ppl-l" for="${uid}-m">Month</label><select id="${uid}-m" data-f="month"><option value="">Month</option>${months}</select></div>
          <div><label class="ppl-l" for="${uid}-d">Day</label><input id="${uid}-d" data-f="day" type="number" inputmode="numeric" min="1" max="31"></div>
          <div><label class="ppl-l" for="${uid}-y">Year (optional)</label><input id="${uid}-y" data-f="year" type="number" inputmode="numeric" min="1900" max="2100"></div>
        </div>
        <label class="ppl-l" for="${uid}-t">Note (optional)</label>
        <input id="${uid}-t" data-f="note" type="text" maxlength="200" enterkeyhint="done">
        <p class="hint" data-err role="alert" hidden></p>
        <div class="ppl-btns"><button class="btn" type="submit">${editP ? "Save" : "Add"}</button>
        ${editP ? '<button class="btn-quiet" type="button" data-act="cancel">Cancel</button>' : ""}</div>
      </form>`;
    const set = (k, val) => { const el = root.querySelector(`[data-f="${k}"]`); if (el && val != null) el.value = val; };
    set("name", v("name", editP ? editP.name : ""));
    set("day", v("day", editP ? editP.day : ""));
    set("year", v("year", editP && editP.year ? editP.year : ""));
    set("note", v("note", editP ? editP.note : ""));
    mark();
    const next = rows[0];
    const at = !next ? "" : next.n === 0 ? "today" : when(next.n).toLowerCase();
    ctx.summary(next ? `${next.p.name}: ${at}` : "No one yet", false, !next, next ? { as: "pair", parts: [["b", next.p.name], ["span", at]] } : null);
  }

  // Half-typed text counts as unsaved input: an update waits instead of reloading.
  function mark() {
    const dirty = [...root.querySelectorAll("[data-f]")].some((el) => el.tagName === "INPUT" && el.value.trim());
    if (dirty) root.dataset.dirty = "1"; else delete root.dataset.dirty;
  }
  root.addEventListener("input", mark);

  const field = (k) => root.querySelector(`[data-f="${k}"]`);
  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = field("name").value.trim().slice(0, 60);
    const month = Number(field("month").value);
    const day = Number(field("day").value);
    const year = field("year").value ? Number(field("year").value) : 0;
    const err = root.querySelector("[data-err]");
    const problem = !name ? "Type a name." : !month ? "Choose a month."
      : !(day >= 1 && day <= daysIn(month, 2000)) ? `Type a day from 1 to ${month ? daysIn(month, 2000) : 31}.`
      : (year && (year < 1900 || year > new Date().getFullYear())) ? "Check the year or leave it empty."
      : (year && day > daysIn(month, year)) ? `${MONTHS[month - 1]} ${year} has no day ${day}.` : "";
    if (problem) { err.textContent = problem; err.hidden = false; return; }
    const rec = { name, month, day, year, note: field("note").value.trim().slice(0, 200) };
    const id = editing;
    const ok = await change((cur) => {
      if (id && cur.people.some((p) => p.id === id)) return { ...cur, people: cur.people.map((p) => (p.id === id ? { ...p, ...rec } : p)) };
      if (cur.people.length >= MAX_PEOPLE) throw new Error("full");
      return { ...cur, people: [...cur.people, { id: `pe-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, ...rec }] };
    });
    if (ok) { editing = ""; fresh = true; }
    paint();
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    if (btn.dataset.act === "edit") {
      editing = btn.dataset.id;
      fresh = true;
      paint();
      field("name").focus();
    } else if (btn.dataset.act === "cancel") {
      editing = "";
      fresh = true;
      paint();
    } else if (btn.dataset.act === "del") {
      if (confirming !== btn.dataset.id) { confirming = btn.dataset.id; paint(); return; }
      confirming = "";
      if (btn.dataset.id === editing) editing = "";
      await change((cur) => ({ ...cur, people: cur.people.filter((p) => p.id !== btn.dataset.id) }));
      paint();
    }
  });

  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { stop(); return; }
    doc = normalise(await ctx.piece.read());
    paint();
  });

  paint();
}
