// Phone Checkup page (slice 21). Fixed rules in ../js/lib/checkup-rules.js, run in the browser. No
// network call, no analytics, nothing in the URL. Saving is off unless the person ticks "Remember on
// this phone"; "Clear my data" removes it. Storage can throw, so every access is in try/catch.
import { PHONES, BIGGEST, WHERE, makePlan } from "../js/lib/checkup-rules.js";

const KEY = "zimpost.checkup.v1";
// Only these stored values are read and written. Other saved values stay in storage, ignored.
const FIELDS = ["phone", "total", "used", "biggest"];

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
function save(o) {
  try {
    const old = load() || {};
    const next = { ...old };
    for (const k of FIELDS) next[k] = o[k];
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (err) { /* storage may be off */ }
}
function wipe() { try { localStorage.removeItem(KEY); } catch (err) { /* nothing to clear */ } }

const saved = load();
const state = { phone: "iphone15", total: "", used: "", biggest: "", remember: false };
if (saved) {
  for (const k of FIELDS) if (typeof saved[k] === "string") state[k] = saved[k];
  state.remember = true;
}

const formEl = document.getElementById("ck-form");
const planEl = document.getElementById("ck-plan");

function opts(list, cur, blank) {
  return (blank ? `<option value=""${cur ? "" : " selected"}>${esc(blank)}</option>` : "") +
    list.map((o) => `<option value="${esc(o.id)}"${o.id === cur ? " selected" : ""}>${esc(o.label)}</option>`).join("");
}

function renderForm() {
  const w = WHERE[state.phone] || WHERE.android;
  formEl.innerHTML = `
    <div class="field"><label for="ck-phone">Your phone</label><select id="ck-phone" data-k="phone">${opts(PHONES, state.phone)}</select></div>
    <div class="ck-pair"><div class="field"><label for="ck-total">Total storage, GB</label><input id="ck-total" data-k="total" type="text" inputmode="decimal" maxlength="5" value="${esc(state.total)}"></div>
    <div class="field"><label for="ck-used">Storage used, GB</label><input id="ck-used" data-k="used" type="text" inputmode="decimal" maxlength="5" value="${esc(state.used)}"></div></div>
    <p class="hint">Find storage in ${esc(w.storage)}.</p>
    <div class="field"><label for="ck-big">Biggest storage category</label><select id="ck-big" data-k="biggest">${opts(BIGGEST, state.biggest, "Skip")}</select></div>
    <label class="ck-check"><input type="checkbox" id="ck-rem" data-k="remember"${state.remember ? " checked" : ""}> <span>Remember on this phone</span></label>
    <button class="btn-quiet ck-clear" type="button" id="ck-clear">Clear my data</button>`;
}

function renderPlan() {
  const items = makePlan(state);
  const none = items.length ? "" : `<p class="hint">Type your storage numbers or pick the biggest category to get your steps.</p>`;
  planEl.innerHTML = `<h2 class="pl-h">Your plan</h2>` + none + items.map((it) => `<section class="ck-item"><h3>${esc(it.title)}</h3><ol>${it.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p class="hint">Based on: ${esc(it.basis)}</p></section>`).join("") +
    `<p class="hint">This is general guidance, not a diagnosis.</p>`;
}

function persist() {
  if (state.remember) save(state); else wipe();
}

formEl.addEventListener("input", (e) => {
  const k = e.target.dataset && e.target.dataset.k;
  if (!k) return;
  state[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  if (k === "phone") { renderForm(); const again = document.getElementById("ck-phone"); if (again) again.focus(); }
  persist();
  renderPlan();
});
formEl.addEventListener("click", (e) => {
  if (e.target.id !== "ck-clear") return;
  wipe();
  Object.assign(state, { total: "", used: "", biggest: "", remember: false });
  renderForm();
  renderPlan();
});

renderForm();
renderPlan();
