// The event form (Mekonging's calendarFormScreen, ported), shown inside the card. It keeps a draft
// on the device while typing, so a reload or an update never loses what was typed, and it marks
// itself data-dirty so the update check waits. Drops Mekonging's travel fields (cost, rating).
import { esc } from "./dom.js";
import { LEADS, DEFAULT_LEAD } from "./reminders.js";
import { t } from "./i18n.js";

export const TYPES = [["event", "Event"], ["appointment", "Appointment"], ["reminder", "Reminder"]];
export const ICON = { event: "\u{1F5D3}", appointment: "\u{1F4CC}", reminder: "\u{23F0}" };
// A type may carry a default title. Switching type fills an empty title only, never a typed one.
const DEFAULT_TITLE = { appointment: "Appointment", reminder: "Reminder" };

const pad = (n) => String(n).padStart(2, "0");

function plusHour(time) {
  const [h, m] = time.split(":").map(Number);
  const total = Math.min(h * 60 + m + 60, 23 * 60 + 59);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function options(list, value) {
  return list.map(([v, label]) => `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(label)}</option>`).join("");
}

// zone: the element to fill. start: { editId, fields }. hooks: { onSave(fields, editId), onCancel(), onDraft(draft|null) }.
export function openForm(zone, start, hooks) {
  const f = start.fields;
  const editing = Boolean(start.editId);
  zone.hidden = false;
  zone.innerHTML = `
    <form class="cal-form" novalidate>
      <h3 class="cal-form-title">${editing ? "Edit entry" : "Add to calendar"}</h3>
      <div class="field"><label for="cf-title">Title</label><input id="cf-title" name="title" type="text" maxlength="120" autocomplete="off" value="${esc(f.title)}" placeholder="For example, Dentist"></div>
      <div class="field"><label for="cf-date">Date</label><input id="cf-date" name="date" type="date" value="${esc(f.date)}"></div>
      <div class="field cal-check"><input id="cf-allday" name="allDay" type="checkbox"${f.allDay ? " checked" : ""}><label for="cf-allday">All day</label></div>
      <div class="cal-times" ${f.allDay ? "hidden" : ""}>
        <div class="field"><label for="cf-time">Time (optional)</label><input id="cf-time" name="time" type="time" value="${esc(f.time)}"></div>
        <div class="field"><label for="cf-end">Ends (optional)</label><input id="cf-end" name="end" type="time" value="${esc(f.end)}"></div>
      </div>
      <details class="cal-more"${editing || f.place || f.note || f.type !== "event" || start.restored ? " open" : ""}><summary>More options</summary>
      <div class="field"><label for="cf-type">Type</label><select id="cf-type" name="type">${options(TYPES, f.type)}</select></div>
      <div class="field"><label for="cf-place">Where (optional)</label><input id="cf-place" name="place" type="text" maxlength="120" autocomplete="off" value="${esc(f.place)}"></div>
      <div class="field"><label for="cf-note">Note (optional)</label><textarea id="cf-note" name="note" rows="3" maxlength="1000">${esc(f.note)}</textarea></div>
      <div class="field"><label for="cf-remind">Reminder</label><select id="cf-remind" name="remind">${options(LEADS, f.remind)}</select></div>
      <p class="hint">Shows in Coming up. Device alerts need notifications allowed and the app open; the list is the reliable one.</p>
      </details>
      <p class="notice" id="cf-status" role="status"></p>
      <div class="cal-form-actions">
        <button class="btn" type="submit">${editing ? "Save changes" : "Save"}</button>
        <button class="btn-quiet" type="button" data-act="cancel">Cancel</button>
      </div>
    </form>`;
  const form = zone.querySelector("form");
  const status = zone.querySelector("#cf-status");
  const el = form.elements;
  const read = () => ({
    date: el.date.value, allDay: el.allDay.checked,
    time: el.allDay.checked ? "" : el.time.value, end: el.allDay.checked ? "" : el.end.value,
    type: el.type.value, title: el.title.value.trim(), place: el.place.value.trim(),
    note: el.note.value.trim(), remind: Number(el.remind.value),
  });
  const initial = start.restored ? "" : JSON.stringify(read()); // a restored draft is unsaved text
  const touched = () => {
    const dirty = JSON.stringify(read()) !== initial;
    if (dirty) form.dataset.dirty = "1"; else delete form.dataset.dirty;
    hooks.onDraft(dirty ? { editId: start.editId || null, fields: read() } : null);
  };
  if (start.restored) form.dataset.dirty = "1";
  form.addEventListener("input", touched);
  form.addEventListener("change", (event) => {
    if (event.target === el.allDay) zone.querySelector(".cal-times").hidden = el.allDay.checked;
    if (event.target === el.type && !el.title.value.trim() && DEFAULT_TITLE[el.type.value]) el.title.value = DEFAULT_TITLE[el.type.value];
    touched();
  });
  // Escape closes the form. With unsaved text it asks first, and a "no" keeps the form and the text (never lose typed input);
  // a "yes" is the same as Cancel, so the discarded text is offered back with Undo.
  form.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    if (form.dataset.dirty && !window.confirm(t("eventform.discardAsk"))) return;
    const typed = form.dataset.dirty ? read() : null;
    hooks.onDraft(null);
    hooks.onCancel(typed);
  });
  if (!editing && !start.restored) el.title.focus({ preventScroll: false }); // like Google Calendar: the title comes first and has focus
  // Cancel with typed text hands the fields to the caller, which offers Undo (nothing typed is lost).
  zone.querySelector("[data-act='cancel']").addEventListener("click", () => { const typed = form.dataset.dirty ? read() : null; hooks.onDraft(null); hooks.onCancel(typed); });
  // A wrong input says what is wrong, marks the field and moves focus to it (ZP-M5).
  const flag = (field, message) => {
    status.textContent = message;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", "cf-status");
    field.focus();
  };
  form.addEventListener("input", (event) => { if (event.target.getAttribute && event.target.getAttribute("aria-invalid")) event.target.removeAttribute("aria-invalid"); });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const out = read();
    if (!out.date) { flag(el.date, "Pick a date."); return; }
    out.title = out.title || DEFAULT_TITLE[out.type] || "";
    if (!out.title) { flag(el.title, "Add a title."); return; }
    if (out.time && out.end && out.end <= out.time) { flag(el.end, "The end must be after the start."); return; }
    if (out.time && !out.end) out.end = plusHour(out.time);
    status.textContent = "";
    // "Unsaved" and the draft are cleared only after the save succeeded; a failed save keeps both.
    try {
      await hooks.onSave(out, start.editId || null);
      delete form.dataset.dirty;
      hooks.onDraft(null);
    } catch {
      status.textContent = "Could not save. Your text is kept. Try again.";
    }
  });
}

// Fields of a blank entry for a day, for the quick-add chips.
export function blank(date, type, lead) {
  return { date, allDay: false, time: "", end: "", type, title: DEFAULT_TITLE[type] || "", place: "", note: "", remind: lead == null ? DEFAULT_LEAD : lead };
}
