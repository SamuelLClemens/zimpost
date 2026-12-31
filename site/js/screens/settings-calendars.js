// Settings > Calendars (slice 13b, owner decision 2026-12-03): the owner's own list of calendars,
// each with a name and a colour, switched on or off, renamed, recoloured or removed. A Show only
// calendar is added with its secret link, kept on this phone only (js/lib/secrets.js) and never shown
// again: the screen shows only its host. The Google test button appears only once the server says
// Google sign-in is set up, so seeing it is the owner's setup check (design section 5, G4).
import * as secrets from "../lib/secrets.js";
import { flag, unlink, clearOnInput } from "../lib/field-error.js";
import * as cals from "../lib/cal-list.js";
import { ALLOWED_HOSTS, forget } from "../lib/calendar-sources.js";
import { api } from "../lib/api.js";
import { startGoogle } from "../lib/oauth-start.js";
import { esc } from "../lib/dom.js";

let open = null; // { id, panel }: at most one row panel open at a time
let current = null; // the Calendars section on screen now
let pageshowBound = false;

const swatch = (colour) => `<span class="cal-swatch cal-c-${esc(colour)}" aria-hidden="true"></span>`;

function statusOf(c) {
  if (c.kind === "google") return "Google account";
  const host = secrets.linkHost(c.id);
  return host ? `Show only. Host: ${host}.` : "Show only. No link saved.";
}

function paletteHtml(selected) {
  return `<fieldset class="cal-palette"><legend>Colour</legend>${cals.PALETTE.map((p) => `
    <label class="cal-pick"><input type="radio" name="colour" value="${p.key}"${p.key === selected ? " checked" : ""}>${swatch(p.key)}<span>${esc(p.label)}</span></label>`).join("")}
  </fieldset>`;
}

function panelHtml(c) {
  if (!open || open.id !== c.id) return "";
  if (open.panel === "rename") {
    return `<form class="cal-panel" data-form="rename" data-id="${c.id}" novalidate>
      <label for="rn-${c.id}">New name</label>
      <input id="rn-${c.id}" name="name" type="text" maxlength="${cals.MAX_NAME}" autocomplete="off" value="${esc(c.name)}">
      <p class="hint" data-status role="status"></p>
      <p class="cal-form-actions"><button class="btn" type="submit">Save name</button> <button class="btn-quiet" type="button" data-act="close">Cancel</button></p>
    </form>`;
  }
  if (open.panel === "colour") {
    return `<form class="cal-panel" data-form="colour" data-id="${c.id}" novalidate>
      ${paletteHtml(c.colour)}
      <p class="cal-form-actions"><button class="btn-quiet" type="button" data-act="close">Done</button></p>
    </form>`;
  }
  return `<div class="cal-panel" data-id="${c.id}">
    <p>Remove ${esc(c.name)}? Its secret link is deleted from this phone. You can add it again later.</p>
    <p class="cal-form-actions"><button class="btn" type="button" data-act="remove-yes" data-id="${c.id}">Remove</button> <button class="btn-quiet" type="button" data-act="close">Keep it</button></p>
  </div>`;
}

function rowHtml(c) {
  const id = c.id;
  return `<li class="cal-row" data-id="${id}"${c.enabled ? "" : " data-off"}>
    <div class="cal-row-head">${swatch(c.colour)}<div class="cal-row-text"><strong>${esc(c.name)}</strong><span class="hint">${esc(statusOf(c))}</span></div>
      <button class="btn-quiet cal-toggle" type="button" data-act="toggle" data-id="${id}" aria-pressed="${c.enabled}" aria-label="Show ${esc(c.name)} on the calendar">${c.enabled ? "On" : "Off"}</button></div>
    <p class="cal-form-actions"><button class="btn-quiet" type="button" data-act="rename" data-id="${id}">Rename</button> <button class="btn-quiet" type="button" data-act="colour" data-id="${id}">Colour</button> <button class="btn-quiet" type="button" data-act="remove" data-id="${id}">Remove</button></p>
    ${panelHtml(c)}
  </li>`;
}

function listHtml() {
  const all = cals.list();
  if (!all.length) return `<p class="hint">No calendars yet. Add one below.</p>`;
  return `<ul class="cal-list">${all.map(rowHtml).join("")}</ul>`;
}

function addHtml() {
  return `<form class="cal-panel" data-form="add" novalidate>
    <h3 class="cal-add-title">Add a calendar (Show only)</h3>
    <label for="add-name">Name</label>
    <input id="add-name" name="name" type="text" maxlength="${cals.MAX_NAME}" autocomplete="off" placeholder="For example, Family">
    ${paletteHtml(cals.freeColour())}
    <label for="add-link">Secret link</label>
    <input id="add-link" name="link" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste the secret calendar link">
    <p class="hint">Read only, and it can be a few hours behind. Anyone who has the link can read that calendar. It is saved on this phone, sent to our server only to read the calendar, and never shown again.</p>
    <p class="hint" data-status role="status"></p>
    <p class="cal-form-actions"><button class="btn" type="submit">Save calendar</button> <button class="btn-quiet" type="button" data-act="add-cancel">Cancel</button></p>
  </form>`;
}

export function calendarsHtml() {
  return `
    <section class="card" id="calendars">
      <h2 class="cal-form-title">Calendars</h2>
      <p class="hint">Each calendar has its own name and colour on the calendar card. Switch one off to hide it.</p>
      <div data-cal-list>${listHtml()}</div>
      <div data-cal-add><button class="btn" type="button" data-act="add">Add a calendar</button></div>
      <div class="cal-google" data-google hidden>
        <h3 class="cal-add-title">Google sign-in test</h3>
        <p class="hint">A test only. It checks that Google sends you back into Zimpost. Nothing is saved.</p>
        <p class="hint" data-google-status role="status"></p>
        <button class="btn-quiet" type="button" data-act="google-test">Test Google sign-in</button>
      </div>
    </section>`;
}

// Any typed text that differs from what was there blocks automatic reloads (update delivery rule).
function markDirty(form) {
  const typed = Array.from(form.querySelectorAll("input[type=text], input[type=password]")).some((i) => i.value !== i.defaultValue);
  if (typed) form.dataset.dirty = "1"; else delete form.dataset.dirty;
}

function checkLink(value) {
  if (!value) return { error: "Paste the secret link first." };
  let url = null;
  try { url = new URL(value); } catch (err) { url = null; }
  if (!url || url.protocol !== "https:") return { error: "That is not a secure link (it must start with https)." };
  if (!ALLOWED_HOSTS.includes(url.hostname)) return { error: `The host ${url.hostname} is not allowed. Allowed: ${ALLOWED_HOSTS.join(", ")}.` };
  return { host: url.hostname };
}

export function bindCalendars(root) {
  const section = root.querySelector("#calendars");
  const listBox = section.querySelector("[data-cal-list]");
  const addBox = section.querySelector("[data-cal-add]");
  open = null;
  const paintList = () => { listBox.innerHTML = listHtml(); };
  const paintAddButton = () => { addBox.innerHTML = `<button class="btn" type="button" data-act="add">Add a calendar</button>`; };
  const focus = (selector) => { const el = section.querySelector(selector); if (el) el.focus(); };

  section.addEventListener("input", (event) => {
    const form = event.target.closest("form");
    if (form) markDirty(form);
  });

  section.addEventListener("change", (event) => {
    const form = event.target.closest("form[data-form=colour]");
    if (!form || event.target.name !== "colour") return;
    cals.update(form.dataset.id, { colour: event.target.value });
    paintList();
    focus(`form[data-form=colour] input[value="${event.target.value}"]`);
  });

  section.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    const id = btn.dataset.id;
    if (act === "toggle") {
      const c = cals.get(id);
      if (!c) return;
      cals.update(id, { enabled: !c.enabled });
      const on = !c.enabled;
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "On" : "Off";
      btn.closest(".cal-row").toggleAttribute("data-off", !on);
    } else if (act === "rename" || act === "colour" || act === "remove") {
      open = open && open.id === id && open.panel === act ? null : { id, panel: act };
      paintList();
      if (open) focus(act === "rename" ? `#rn-${id}` : act === "colour" ? "form[data-form=colour] input:checked" : "[data-act=remove-yes]");
    } else if (act === "close") {
      const back = open;
      open = null;
      paintList();
      if (back) focus(`button[data-act="${back.panel}"][data-id="${back.id}"]`);
    } else if (act === "remove-yes") {
      secrets.setLink(id, "");
      forget(id);
      cals.remove(id);
      open = null;
      paintList();
      focus("[data-act=add]");
    } else if (act === "add") {
      addBox.innerHTML = addHtml();
      focus("#add-name");
    } else if (act === "add-cancel") {
      paintAddButton();
      focus("[data-act=add]");
    } else if (act === "google-test") {
      const status = section.querySelector("[data-google-status]");
      btn.disabled = true;
      status.textContent = "Opening Google...";
      startGoogle({ test: true }).catch((err) => {
        btn.disabled = false;
        const code = err && err.code;
        status.textContent = code === "offline" ? "No connection. Try again."
          : code === "no_storage" ? "This phone cannot save the sign-in. Try again from the Home Screen app."
          : "Google sign-in is not ready yet.";
      });
    }
  });

  clearOnInput(section);
  section.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    const status = form.querySelector("[data-status]");
    if (form.dataset.form === "rename") {
      const name = form.elements.name.value.trim();
      if (!name) { flag(form.elements.name, status, "Type a name first."); return; }
      const id = form.dataset.id;
      cals.update(id, { name });
      open = null;
      paintList();
      focus(`button[data-act=rename][data-id="${id}"]`);
    } else if (form.dataset.form === "add") {
      const name = form.elements.name.value.trim();
      const link = form.elements.link.value.trim();
      unlink(form.elements.name); unlink(form.elements.link);
      if (!name) { flag(form.elements.name, status, "Type a name first."); return; }
      const check = checkLink(link);
      if (check.error) { flag(form.elements.link, status, check.error); return; }
      const colour = (form.querySelector("input[name=colour]:checked") || {}).value;
      const entry = cals.add({ name, colour, kind: "link" });
      secrets.setLink(entry.id, link);
      forget(entry.id);
      form.elements.link.value = "";
      paintAddButton();
      paintList();
      focus(`button[data-act=rename][data-id="${entry.id}"]`);
    }
  });

  // Back from the Google page restores this screen from the back-forward cache: make the test usable again.
  // Settings is painted again on each visit, so a detached section is simply skipped.
  current = section;
  if (!pageshowBound) {
    pageshowBound = true;
    window.addEventListener("pageshow", (event) => {
      if (!event.persisted || !current || !current.isConnected) return;
      const btn = current.querySelector("[data-act=google-test]");
      if (btn) btn.disabled = false;
      const status = current.querySelector("[data-google-status]");
      if (status) status.textContent = "";
    });
  }

  // Seeing the test button is the setup check: the server reports only whether the Google client
  // is configured, never a value. No key or no connection simply leaves it hidden.
  if (secrets.appKey()) {
    api("oauth", { op: "status" })
      .then((r) => { if (r && r.google === true) section.querySelector("[data-google]").hidden = false; })
      .catch(() => {});
  }
}
