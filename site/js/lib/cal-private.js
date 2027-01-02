// The private layers part of the calendar card: the lock forms, the layer switches, the small purple
// marks and the day entries. All data stays in the encrypted vault (private-vault.js); this file only
// draws it and never stores anything itself. Marks carry no text on a phone. Wording is neutral.
import { esc } from "./dom.js";
import * as vault from "./private-vault.js";
import { LAYERS, layer, addEntry, removeEntry, onDay, layersOn, pinOk } from "./private-layers.js";
import { newId } from "./cal-log.js";

const waitText = (ms) => (ms >= 60000 ? `${Math.ceil(ms / 60000)} minutes` : `${Math.max(1, Math.ceil(ms / 1000))} seconds`);
const PIN_ATTRS = 'type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" autocapitalize="off"';

// hooks: { repaint(), sel() -> "YYYY-MM-DD", alive() -> false once the card is gone }
export function createPrivate(hooks) {
  const s = { vs: { exists: false, unlocked: false, waitMs: 0 }, ui: "closed", msg: "", busy: false, wipeAsk: false };

  async function refresh() { s.vs = await vault.status(); hooks.repaint(); }
  const off = vault.onChange(() => {
    if (hooks.alive && !hooks.alive()) { off(); return; }
    s.ui = "closed"; s.wipeAsk = false; refresh();
  });
  refresh();

  const data = () => vault.snapshot();
  const marks = (ds) => (data() ? layersOn(data(), ds) : []);
  const dirty = (root) => Boolean(root.querySelector("[data-pv][data-dirty='1']"));

  const layerButton = (l, d) => `<button class="cal-chip" type="button" data-act="pv-layer" data-id="${l.id}" aria-pressed="${d.show[l.id] !== false}"><span class="cal-pv" aria-hidden="true"></span>${esc(l.label)}</button>`;

  // LAYER-1: Habits in the chip row, only while the layers are open and not hidden.
  const rowChip = () => (data() && !data().hide ? layerButton(layer("habits"), data()) : "");

  function chip() {
    if (s.vs.unsupported) return '<p class="hint">Private layers need a browser that can keep encrypted data on this device.</p>';
    const d = data();
    let inner;
    if (d) {
      const sw = LAYERS.map((l) => layerButton(l, d)).join("");
      inner = `<div class="cal-chips" role="group" aria-label="Private layers">${sw}</div>
        <div class="cal-chips"><button class="cal-chip" type="button" data-act="pv-hide">${d.hide ? "Show private layers" : "Hide private layers"}</button>
        <button class="cal-chip" type="button" data-act="pv-lock">Lock</button>
        ${s.wipeAsk ? '<button class="cal-chip cal-del" type="button" data-act="pv-wipeok">Tap to delete all private data</button><button class="cal-chip" type="button" data-act="pv-wipeno">Keep</button>' : '<button class="cal-chip" type="button" data-act="pv-wipe">Delete all private data</button>'}</div>
        <p class="hint">Kept on this device, encrypted with your PIN. It leaves only inside a backup file you switch it into, locked with the code the app made. Locks after 30 seconds away from the app. A personal log, not medical advice. A forgotten PIN cannot be recovered; deleting all data lets you start again.</p>`;
    } else if (s.ui === "unlock" || s.ui === "setup") {
      const setup = s.ui === "setup";
      inner = `<form class="cal-pvform" data-pv="${setup ? "setup" : "unlock"}" novalidate>
        <div class="field"><label for="pv-pin">${setup ? "Choose a PIN (4 to 8 digits)" : "PIN"}</label><input id="pv-pin" name="pin" ${PIN_ATTRS}></div>
        ${setup ? `<div class="field"><label for="pv-pin2">Repeat the PIN</label><input id="pv-pin2" name="pin2" ${PIN_ATTRS}></div><p class="hint">Six or more digits protect better than four. Private layers are never synced or sent to our server. They leave this phone only inside a backup file you switch them into, locked with the code the app made, not with your PIN.</p>` : ""}
        <p class="notice" role="status">${esc(s.msg)}</p>
        <div class="cal-form-actions"><button class="btn" type="submit"${s.busy ? " disabled" : ""}>${s.busy ? "Working" : setup ? "Create" : "Unlock"}</button><button class="btn-quiet" type="button" data-act="pv-cancel">Cancel</button></div></form>`;
    } else {
      const wait = s.vs.waitMs > 0 ? `<p class="notice">Too many tries. Wait ${esc(waitText(s.vs.waitMs))}.</p>` : "";
      inner = `<div class="cal-chips"><button class="cal-chip" type="button" data-act="pv-open">${s.vs.exists ? "Unlock private layers" : "Set up private layers"}</button></div>${wait}`;
    }
    return `<section class="cal-priv"><h3 class="cal-h">Private</h3>${inner}</section>`;
  }

  function dayHtml(ds) {
    const d = data();
    if (!d || d.hide) return "";
    const list = onDay(d, ds).map((e) => `<li class="cal-hol"><span class="cal-pv" aria-hidden="true"></span><span><strong>${esc(e.kind)}</strong> <span class="cal-sub">${esc(layer(e.layer).label)}</span>${e.note ? `<span class="cal-sub">${esc(e.note)}</span>` : ""}</span>
      <button class="btn-quiet" type="button" data-act="pv-del" data-id="${esc(e.id)}">Delete</button></li>`).join("");
    const opts = LAYERS.map((l) => `<optgroup label="${esc(l.label)}">${l.kinds.map((k) => `<option value="${l.id}|${esc(k)}">${esc(k)}</option>`).join("")}</optgroup>`).join("");
    return `<section class="cal-priv-day"><h3 class="cal-h">Private on this day</h3>${list ? `<ul class="cal-hols">${list}</ul>` : '<p class="cal-empty-line">Nothing logged.</p>'}
      <form class="cal-pvform" data-pv="add" novalidate><div class="field"><label for="pv-kind">Add</label><select id="pv-kind" name="kind">${opts}</select></div>
      <div class="field"><label for="pv-note">Note (optional)</label><input id="pv-note" name="note" type="text" maxlength="500" autocomplete="off"></div>
      <div class="cal-form-actions"><button class="btn-quiet" type="submit">Save private entry</button></div></form></section>`;
  }

  async function act(el) {
    const a = el.dataset.act;
    if (a === "pv-open") { s.ui = s.vs.exists ? "unlock" : "setup"; s.msg = ""; hooks.repaint(); }
    else if (a === "pv-cancel") { s.ui = "closed"; s.msg = ""; hooks.repaint(); }
    else if (a === "pv-lock") vault.lock();
    else if (a === "pv-hide") await vault.update((d) => ({ ...d, hide: !d.hide }));
    else if (a === "pv-layer") await vault.update((d) => ({ ...d, show: { ...d.show, [el.dataset.id]: d.show[el.dataset.id] === false } }));
    else if (a === "pv-del") await vault.update((d) => removeEntry(d, el.dataset.id));
    else if (a === "pv-wipe") { s.wipeAsk = true; hooks.repaint(); }
    else if (a === "pv-wipeno") { s.wipeAsk = false; hooks.repaint(); }
    else if (a === "pv-wipeok") { await vault.wipe(); s.msg = ""; }
  }

  async function submit(form) {
    const kind = form.dataset.pv;
    const f = form.elements;
    if (kind === "add") {
      const [lay, k] = String(f.kind.value).split("|");
      const note = f.note.value;
      delete form.dataset.dirty;
      await vault.update((d) => addEntry(d, { layer: lay, kind: k, note, date: hooks.sel() }, newId()));
      return;
    }
    if (s.busy) return;
    const pin = f.pin.value;
    const pin2 = f.pin2 ? f.pin2.value : "";
    delete form.dataset.dirty; // the PIN is consumed here; the repaint may clear the field
    if (kind === "setup") {
      if (!pinOk(pin)) { s.msg = "Use 4 to 8 digits."; hooks.repaint(); return; }
      if (pin !== pin2) { s.msg = "The two PINs differ."; hooks.repaint(); return; }
    }
    s.busy = true; s.msg = ""; hooks.repaint();
    try {
      if (kind === "setup") await vault.setup(pin);
      else {
        const r = await vault.unlock(pin);
        if (!r.ok) s.msg = r.waitMs > 0 ? `That PIN did not work. Wait ${waitText(r.waitMs)}.` : `That PIN did not work. ${r.left} ${r.left === 1 ? "try" : "tries"} before a wait.`;
      }
    } catch (err) { s.msg = err && err.code === "exists" ? "A private vault already exists." : "This browser could not save private data."; }
    s.busy = false;
    await refresh();
  }

  // A PIN or a note being typed must not be wiped by a repaint or an update.
  function watchInput(root) {
    root.addEventListener("input", (event) => {
      const form = event.target.closest && event.target.closest("[data-pv]");
      if (!form) return;
      const typed = [...form.elements].some((x) => (x.name === "pin" || x.name === "pin2" || x.name === "note") && x.value);
      if (typed) form.dataset.dirty = "1"; else delete form.dataset.dirty;
    });
  }

  return { chip, rowChip, dayHtml, marks, act, submit, dirty, watchInput, open: () => Boolean(data()), hidden: () => Boolean(data() && data().hide), names: (ids) => ids.map((i) => layer(i).short) };
}
