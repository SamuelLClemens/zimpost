// Phone Checkup page (slice 21). Fixed rules in ../js/lib/checkup-rules.js, run in the browser. No
// network call, no analytics, nothing in the URL. Saving is off unless the person ticks "Remember on
// this phone"; "Clear my data" removes it. Storage can throw, so every access is in try/catch.
import { PHONES, BIGGEST, WHERE, makePlan } from "../js/lib/checkup-rules.js";

const KEY = "zimpost.checkup.v1";
const FIELDS = ["capacity", "cycles", "total", "used"];

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const o = raw ? JSON.parse(raw) : null;
    return o && typeof o === "object" ? o : null;
  } catch (err) {
    return null;
  }
}
function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (err) { /* storage may be off */ } }
function wipe() { try { localStorage.removeItem(KEY); } catch (err) { /* nothing to clear */ } }

const saved = load();
const state = { phone: "iphone15", capacity: "", cycles: "", status: "", total: "", used: "", biggest: "", remember: false, ...(saved || {}) };
if (saved) state.remember = true;

const formEl = document.getElementById("ck-form");
const planEl = document.getElementById("ck-plan");

function opts(list, cur, blank) {
  return (blank ? `<option value=""${cur ? "" : " selected"}>${esc(blank)}</option>` : "") +
    list.map((o) => `<option value="${esc(o.id)}"${o.id === cur ? " selected" : ""}>${esc(o.label)}</option>`).join("");
}

function statusField() {
  if (state.phone === "pixel") return `<div class="field"><label for="ck-status">Battery status word</label><select id="ck-status" data-k="status"><option value="">Skip</option><option value="normal"${state.status === "normal" ? " selected" : ""}>Normal</option><option value="reduced"${state.status === "reduced" ? " selected" : ""}>Reduced</option></select></div>`;
  if (state.phone === "samsung") return `<div class="field"><label for="ck-status">Battery status word</label><select id="ck-status" data-k="status"><option value="">Skip</option><option value="normal"${state.status === "normal" ? " selected" : ""}>Normal</option><option value="weak"${state.status === "weak" ? " selected" : ""}>Weak</option><option value="bad"${state.status === "bad" ? " selected" : ""}>Bad</option></select></div>`;
  return "";
}

function renderForm() {
  const w = WHERE[state.phone] || WHERE.android;
  const iphone = state.phone === "iphone15" || state.phone === "iphone14";
  const cap = iphone || state.phone === "pixel";
  formEl.innerHTML = `
    <div class="field"><label for="ck-phone">Your phone</label><select id="ck-phone" data-k="phone">${opts(PHONES, state.phone)}</select></div>
    ${cap ? `<div class="field"><label for="ck-capacity">Battery maximum capacity, percent</label><input id="ck-capacity" data-k="capacity" type="text" inputmode="numeric" maxlength="3" value="${esc(state.capacity)}"><p class="hint">${w.battery ? "Find it in " + esc(w.battery) + "." : ""} Skip it if you cannot find it.</p></div>` : ""}
    ${state.phone === "iphone15" || state.phone === "pixel" ? `<div class="field"><label for="ck-cycles">Cycle count</label><input id="ck-cycles" data-k="cycles" type="text" inputmode="numeric" maxlength="5" value="${esc(state.cycles)}"></div>` : ""}
    ${statusField()}
    <div class="ck-pair"><div class="field"><label for="ck-total">Total storage, GB</label><input id="ck-total" data-k="total" type="text" inputmode="decimal" maxlength="5" value="${esc(state.total)}"></div>
    <div class="field"><label for="ck-used">Storage used, GB</label><input id="ck-used" data-k="used" type="text" inputmode="decimal" maxlength="5" value="${esc(state.used)}"></div></div>
    <p class="hint">Find storage in ${esc(w.storage)}.</p>
    <div class="field"><label for="ck-big">Biggest storage category</label><select id="ck-big" data-k="biggest">${opts(BIGGEST, state.biggest, "Skip")}</select></div>
    <label class="ck-check"><input type="checkbox" id="ck-rem" data-k="remember"${state.remember ? " checked" : ""}> <span>Remember on this phone</span></label>
    <button class="btn-quiet ck-clear" type="button" id="ck-clear">Clear my data</button>`;
}

function renderPlan() {
  const items = makePlan(state);
  planEl.innerHTML = `<h2 class="pl-h">Your plan</h2>` + items.map((it) => `<section class="ck-item"><h3>${esc(it.title)}</h3><ol>${it.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p class="hint">Based on: ${esc(it.basis)}</p></section>`).join("") +
    `<p class="hint">This is general guidance, not a diagnosis. For battery service, only go to the maker or its authorised providers.</p>`;
}

function persist() {
  if (state.remember) save(state); else wipe();
}

formEl.addEventListener("input", (e) => {
  const k = e.target.dataset && e.target.dataset.k;
  if (!k) return;
  state[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  if (k === "phone") { state.status = ""; state.cycles = ""; renderForm(); const again = document.getElementById("ck-phone"); if (again) again.focus(); }
  persist();
  renderPlan();
});
formEl.addEventListener("click", (e) => {
  if (e.target.id !== "ck-clear") return;
  wipe();
  Object.assign(state, { capacity: "", cycles: "", status: "", total: "", used: "", biggest: "", remember: false });
  renderForm();
  renderPlan();
});

renderForm();
renderPlan();
void FIELDS;
