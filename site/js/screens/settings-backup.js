// Settings > Back up everything (ZP-B1, MP-7). A locked file only you can open, a way to check that it opens,
// restore, and "undo to yesterday" from the safety copies on this phone. The file goes to the share sheet, or to
// a download where there is none; nothing is sent anywhere. A code or phrase is never stored or logged. What is
// typed lives in its field, emptied when the step ends, the page is left, or the app is hidden too long. A new
// code also lives in memory, until the file is made, the step is cancelled or the page is left; hiding the app
// does not drop it, so it can be copied to a password manager.
import * as backup from "../lib/backup.js";
import * as lock from "../lib/backup-lock.js";
import * as safety from "../lib/safety-copy.js";
import * as vault from "../lib/private-vault.js";
import { pinOk } from "../lib/private-layers.js";
import { saveText, stamp } from "../lib/download.js";
import { esc } from "../lib/dom.js";
import * as store from "../lib/store.js";
import { isPending } from "../lib/save-state.js";
import { isDay } from "../lib/export-due.js";
import { t, d } from "../lib/i18n.js";

const ROWS = [["pieces", "backup.row.pieces"], ["cards", "backup.row.cards"], ["places", "backup.row.places"], ["calendars", "backup.row.calendars"], ["settings", "backup.row.settings"]];
const BINARY = "application/octet-stream";
const PHRASE_WHY = { common: "backup.phraseCommon", short: "backup.phraseShort", repeated: "backup.phraseRepeated", sequence: "backup.phraseSequence", few: "backup.phraseFew" };
const AWAY_MS = 30000;
const MAX_FILE = backup.MAX_BYTES * 1.5;   // the .json form of a locked file is a third larger

const dayLine = (key, field, none) => {
  const day = store.get(field);
  return esc(isDay(day) ? t(key, { day }) : t(none));
};
const lastHtml = () => dayLine("backup.last", "lastExport", "backup.never");
const checkedHtml = () => dayLine("backup.checked", "lastCheck", "backup.notChecked");
const when = (v) => {
  const date = new Date(v);
  return Number.isNaN(date.getTime()) ? "" : d(date, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export function backupHtml() {
  return `<section class="card" id="backup">
    <h2 class="pl-h">Back up everything</h2>
    <p class="hint">${esc(t("backup.intro"))}</p>
    <p class="hint" id="bk-last">${lastHtml()}</p>
    <p class="hint" id="bk-checked">${checkedHtml()}</p>
    <div class="wl-tools">
      <button type="button" class="btn" data-bk-save>${esc(t("backup.make"))}</button>
      <label class="btn-quiet wl-file">${esc(t("backup.check"))}<input type="file" data-bk-check class="sr-only"></label>
      <label class="btn-quiet wl-file">${esc(t("backup.restore"))}<input type="file" data-bk-file class="sr-only"></label>
    </div>
    <div id="bk-flow"></div>
    <div id="bk-preview"></div>
    <p class="hint" id="bk-status" role="status"></p>
    <div id="bk-undo"></div>
    <p class="hint">${esc(t("backup.copyNote"))}</p>
  </section>`;
}

function table(columns) {
  return `<table class="bk-table"><thead><tr><th scope="col">${esc(t("backup.what"))}</th>${columns.map(([head]) => `<th scope="col">${esc(head)}</th>`).join("")}</tr></thead><tbody>${ROWS.map(([k, label]) =>
    `<tr><th scope="row">${esc(t(label))}</th>${columns.map(([, counts]) => `<td>${counts[k]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

const button = (label, attr, main) => `<button type="button" class="${main ? "btn" : "btn-quiet"}" ${attr}>${esc(label)}</button>`;
const actions = (...buttons) => `<p class="cal-form-actions">${buttons.join(" ")}</p>`;
const field = (attr, label, auto) => `<div class="field"><label>${esc(label)}<input type="password" ${attr} autocomplete="${auto}" autocapitalize="none" spellcheck="false"></label></div>`;
const pinField = (attr, label) => `<div class="field"><label>${esc(label)}<input type="password" ${attr} inputmode="numeric" maxlength="8" autocomplete="off" autocapitalize="off"></label></div>`;
const pinWhy = (r) => (r.waitMs > 0 ? t("backup.pvWait", { n: Math.ceil(r.waitMs / 1000) }) : t("backup.pvWrong"));
const reveal = () => `<label class="bk-show"><input type="checkbox" data-bk-reveal> ${esc(t("backup.show"))}</label>`;

// Text typed and not saved anywhere on a screen, this card's own steps and the Settings search aside.
function typing() {
  if (isPending()) return true;
  return [...document.querySelectorAll("#screen [data-dirty='1'], #screen textarea, #screen input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]):not([type=file])")]
    .some((el) => !el.closest("#backup, .set-find") && (el.dataset.dirty === "1" || (el.value !== undefined && el.value !== el.defaultValue)));
}

// A waiting app update is held from the restore or undo preview until the restore is over: it counts as unsaved
// input, and a tap on "Update ready" does nothing meanwhile (lib/update.js). Leaving the page does not drop the
// hold while the restore is being written.
let writing = false;
const holdUpdate = (on) => {
  if (on) Object.assign(document.body.dataset, { dirty: "1", hold: "1" });
  else if (!writing) { delete document.body.dataset.dirty; delete document.body.dataset.hold; }
};

// Leaving the page, or 30 seconds away, empties what was typed (and, on leaving, ends the step).
let current = null;
let hiddenAt = 0;
let away = 0;
if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => { if (current && location.hash !== "#/settings") current.reset(); });
  document.addEventListener("visibilitychange", () => {
    clearTimeout(away);
    if (document.hidden) { hiddenAt = Date.now(); away = setTimeout(() => current && current.empty(), AWAY_MS); return; }
    if (current && hiddenAt && Date.now() - hiddenAt > AWAY_MS) current.empty();
    hiddenAt = 0;
  });
}

export function bindBackup(root) {
  const sec = root.querySelector("#backup");
  if (!sec) return;
  const el = (q) => sec.querySelector(q);
  const flow = el("#bk-flow");
  const box = el("#bk-preview");
  const status = el("#bk-status");
  const say = (text) => { status.textContent = text; };
  let code = "";          // a new code, until the file is made or the step ends
  let ready = null;       // { bytes, name, type } waiting for the share tap
  let picked = null;      // { bytes, check } a picked file that waits for its passphrase
  let pending = null;     // checked data waiting for the confirm tap
  let undoId = "";
  let dropId = "";        // a kept copy that waits for the confirm tap
  let held = null;        // { layers, exists, done, busy }: private layers of a restored file, until added or left out

  let turn = 0;           // goes up when a step ends, so a preview that was still reading stops there
  const showLines = () => { el("#bk-last").innerHTML = lastHtml(); el("#bk-checked").innerHTML = checkedHtml(); };
  const endFlow = () => { code = ""; ready = null; flow.innerHTML = ""; delete flow.dataset.dirty; };
  const endPick = () => { turn += 1; picked = null; pending = null; held = null; undoId = ""; dropId = ""; box.innerHTML = ""; holdUpdate(false); };
  const empty = () => sec.querySelectorAll("input[data-bk-a], input[data-bk-b], input[data-bk-pass], input[data-bk-pin], input[data-bk-pin2]").forEach((i) => { i.value = ""; });
  // Away too long: decrypted private entries are dropped, as the vault itself does.
  const dropPrivate = () => {
    empty();
    if (held) { if (!held.busy) leaveOut(); }   // while they are being saved, the result says what happened
    else if (pending && pending.layers) { endPick(); say(t("backup.pvAway")); }
  };
  current = { empty: dropPrivate, reset: () => { empty(); endFlow(); endPick(); say(""); } };

  const step = (html) => {
    flow.innerHTML = html;
    flow.dataset.dirty = "1";   // an update waits while a code is shown or a file is not yet handed over
    const first = flow.querySelector("input[type=password], button");
    if (first) first.focus();
  };
  const cancel = () => button(t("backup.cancel"), "data-bk-stop");

  function showCode() {
    if (!code) code = lock.newCode();
    step(`<p class="hint">${esc(t("backup.codeHow"))}</p><p class="bk-code" data-bk-code dir="ltr">${esc(code)}</p>
      <p class="hint">${esc(t("backup.lost"))}</p>
      ${actions(button(t("backup.stored"), "data-bk-stored", true), button(t("backup.ownPhrase"), "data-bk-own"), cancel())}`);
  }
  // The private layers switch (D4): offered only under the app's code, and off every time.
  async function typeBack() {
    const made = code;
    const st = await vault.status();
    if (!made || made !== code) return;   // cancelled or left meanwhile
    step(`${field("data-bk-a", t("backup.typeCode"), "current-password")}${reveal()}
      ${st.exists ? `<label class="bk-show"><input type="checkbox" data-bk-pv> ${esc(t("backup.pvSwitch"))}</label><div data-bk-pvbox></div>` : ""}
      ${actions(button(t("backup.lockIt"), "data-bk-lock", true), button(t("backup.seeCode"), "data-bk-again"), cancel())}`);
  }
  const ownPhrase = () => step(`<p class="hint">${esc(t("backup.phraseHow"))}</p>
    ${field("data-bk-a", t("backup.phrase"), "new-password")}${field("data-bk-b", t("backup.phraseAgain"), "new-password")}${reveal()}
    <p class="hint">${esc(t("backup.lost"))}</p>
    ${actions(button(t("backup.lockIt"), "data-bk-lock", true), button(t("backup.useCode"), "data-bk-code-back"), cancel())}`);

  async function makeFile(b) {
    const a = flow.querySelector("[data-bk-a]").value;
    const again = flow.querySelector("[data-bk-b]");
    const first = again ? a : code;
    const second = again ? again.value : a;
    if (again) {
      const problem = lock.phraseProblem(a);
      if (problem) { say(t(PHRASE_WHY[problem])); return; }
    }
    if (lock.prepare(first) !== lock.prepare(second)) { say(t(again ? "backup.phraseDiffers" : "backup.codeDiffers")); return; }
    const pin = flow.querySelector("[data-bk-pin]");
    b.disabled = true;
    say(t("backup.locking"));
    try {
      let layers = null;
      if (pin) {
        const got = await vault.copy(pin.value);
        if (!flow.contains(b)) return;
        if (!got.ok) { b.disabled = false; say(pinWhy(got)); return; }
        layers = got.data;
      }
      const version = (document.getElementById("version") || {}).textContent || "";
      const made = await backup.buildLocked(first, second, layers ? { private: layers } : {}, new Date(), version);
      if (!flow.contains(b)) return;   // cancelled or left while it was working
      let out = { bytes: made.bytes, name: `zimpost-backup-${stamp()}.zplock`, type: BINARY };
      // A share sheet that refuses a binary file gets the same bytes as text in a .json file.
      const takes = (name, type) => navigator.canShare({ files: [new File(["x"], name, { type })] });
      if (navigator.canShare && !takes(out.name, out.type)) {
        const name = `zimpost-backup-${stamp()}.json`;
        if (takes(name, "application/json")) out = { bytes: lock.asText(made.bytes), name, type: "application/json" };
      }
      code = "";
      ready = { ...out, leftOut: made.leftOut };
      const partly = made.leftWhy === "count" ? "backup.leftOutCount" : "backup.leftOut";
      step(`<p class="hint">${esc(made.leftOut ? t(partly, { n: made.leftOut }) : t("backup.ready"))}</p>${layers ? `<p class="hint">${esc(t("backup.hasPrivate"))}</p>` : ""}${actions(button(t("backup.share"), "data-bk-share", true), cancel())}`);
      say("");
    } catch (err) {
      b.disabled = false;
      say(err.why || t(err.code === "locked" ? "backup.pvLocked" : "backup.failed"));
    }
  }

  async function share() {
    const file = ready;
    if (!file) return;
    let out;
    try { out = await saveText(file.name, file.bytes, file.type); } catch (err) { say(t("backup.failed")); return; }
    if (out === "cancelled") { say(t("backup.cancelled")); return; }
    if (out === "unshared") { say(t("backup.notShared")); return; }
    // A file without the voice notes is not recorded as a backup.
    if (!file.leftOut) store.set("lastExport", stamp());
    showLines();
    endFlow();
    say(file.leftOut ? t("backup.handedPartly", { n: file.leftOut }) : t("backup.handed"));
  }

  const askPass = () => {
    box.innerHTML = `${field("data-bk-pass", t("backup.pass"), "current-password")}${reveal()}
      ${actions(button(t("backup.open"), "data-bk-open", true), button(t("backup.cancel"), "data-bk-no"))}`;
    box.querySelector("[data-bk-pass]").focus();
  };

  async function read(passphrase) {
    const job = picked;
    let res;
    try { res = await backup.readFile(job.bytes, passphrase); } catch (err) { res = { ok: false, why: t("backup.unreadable") }; }
    if (picked !== job) return;
    if (res.needsPassphrase) { askPass(); say(t("backup.locked")); return; }
    if (!res.ok) { say(res.why); return; }   // the field keeps its text, so a typing slip can be fixed
    picked = null;
    if (job.check) { showCheck(res); return; }
    await showRestore(res);
  }

  const omittedLine = (count) => (count ? t("backup.omitted", { n: count }) : "");
  const fileFacts = (res) => `<p class="hint">${esc(t("backup.fileMade", { when: when(res.created) || t("backup.unknownDay"), n: res.recordings }))}</p>${
    res.omitted ? `<p class="hint" data-bk-omitted>${esc(omittedLine(res.omitted))}</p>` : ""}`;

  function showCheck(res) {
    box.innerHTML = `${fileFacts(res)}${table([[t("backup.inFile"), res.counts]])}<p class="hint">${esc(t(res.private ? "backup.hasPrivate" : "backup.noPrivate"))}</p>
      <p class="hint">${esc(res.locked ? t("backup.deleteOld") : t("backup.notLocked"))}</p>`;
    if (res.locked) { store.set("lastCheck", stamp()); showLines(); }
    say(t("backup.opens"));
  }

  async function showRestore(res) {
    let now, records, before;
    const at = turn;
    try {
      records = await (await import("../lib/pieces.js")).allRecords({ strict: true });
      now = await backup.currentCounts();
      before = await safety.read("before");
    } catch (err) { say(t("backup.phoneUnread")); return; }
    if (at !== turn) return;
    const missing = backup.emptyRecordings(res.data, records);
    const made = Date.parse(res.created);
    const older = records.some((r) => Number.isFinite(made) && r.updated > made);
    pending = { data: res.data, missing, omitted: res.omitted, layers: res.private };
    holdUpdate(true);
    box.innerHTML = `<p class="hint" role="alert">${esc(t("backup.replaceAsk"))}</p>${fileFacts(res)}
      ${res.locked ? "" : `<p class="hint" data-bk-unlocked>${esc(t("backup.restoreNotLocked"))}</p>`}
      ${older ? `<p class="hint" data-bk-older>${esc(t("backup.older"))}</p>` : ""}
      ${missing ? `<p class="hint">${esc(t("backup.emptyClips", { n: missing }))}</p>` : ""}
      ${before ? `<p class="hint">${esc(t("backup.dropsBefore"))}</p>` : ""}
      ${res.private ? `<p class="hint">${esc(t("backup.pvLater"))}</p>` : ""}
      ${table([[t("backup.now"), now], [t("backup.inFile"), res.counts]])}
      ${actions(button(t("backup.replace"), "data-bk-go", true), button(t("backup.cancel"), "data-bk-no"))}`;
    say(t("backup.nothingYet"));
    box.querySelector("[data-bk-no]").focus();
  }

  async function replace(b) {
    const job = pending;
    const id = undoId;
    if (!job && !id) return;
    if (typing()) { say(t("backup.typing")); return; }
    b.disabled = true;
    say(t("backup.working"));
    holdUpdate(true);
    writing = true;
    let res = null;
    try {
      if (!(await safety.othersDirty())) res = id ? await backup.undo(id) : await backup.restore(job.data);
    } catch (err) {
      res = { ok: false, why: t("backup.restoreFailed") };
    } finally {
      writing = false;
    }
    if (!res) {
      b.disabled = false;
      say(t("backup.otherWindow"));
      if (!box.contains(b)) holdUpdate(false);   // the preview was left while the other windows were asked
      return;
    }
    endPick();
    if (!res.ok) { say(res.why); await paintUndo(); return; }
    const missed = job ? [omittedLine(job.omitted), job.missing ? t("backup.emptyClips", { n: job.missing }) : ""] : [];
    const done = res.same ? t(id ? "backup.undoSame" : "backup.restoredSame") : t(id ? "backup.undone" : "backup.restored");
    // With private layers still to come, "nothing changed" would stop being true.
    say([job && job.layers && res.same ? t("backup.restoredSameRest") : done, ...missed].filter(Boolean).join(" "));
    box.innerHTML = reloadRow();
    if (job && job.layers) await askPrivate(job.layers, status.textContent);
    showLines();
    await paintUndo();
  }

  const reloadRow = () => actions(button(t("backup.reload"), "data-bk-reload", true));

  // The last step of a restore: the file's private layers, written to the vault and nowhere else.
  async function askPrivate(layers, done) {
    const at = turn;
    const st = await vault.status();
    if (at !== turn) return;
    if (st.unsupported) { say(`${done} ${t("backup.pvNoStore")}`); return; }
    held = { layers, exists: st.exists, done };
    holdUpdate(true);
    box.innerHTML = `<p class="hint">${esc(t(st.exists ? "backup.pvHave" : "backup.pvNew"))}</p>
      ${pinField("data-bk-pin", t(st.exists ? "backup.pvPin" : "backup.pvNewPin"))}${st.exists ? "" : pinField("data-bk-pin2", t("backup.pvPinAgain"))}
      ${actions(button(t("backup.pvAdd"), "data-bk-pv-add", true), button(t("backup.pvSkip"), "data-bk-pv-skip"))}`;
  }

  function leaveOut() {
    const { done } = held;
    endPick();
    box.innerHTML = reloadRow();
    say(`${done} ${t("backup.pvSkipped")}`);
  }

  async function addPrivate(b) {
    const job = held;
    const pin = box.querySelector("[data-bk-pin]").value;
    const again = box.querySelector("[data-bk-pin2]");
    if (!pinOk(pin)) { say(t("backup.pvShape")); return; }
    if (again && again.value !== pin) { say(t("backup.pvDiffers")); return; }
    b.disabled = true;
    say(t("backup.working"));
    let r, why = "backup.pvFailed";
    job.busy = true;
    try { r = await vault.bring(pin, job.layers); } catch (err) { if (err.code === "locked") why = "backup.pvLocked"; }
    job.busy = false;
    if (held !== job) return;
    if (!r || !r.ok) { b.disabled = false; say(r ? pinWhy(r) : t(why)); return; }
    endPick();
    box.innerHTML = reloadRow();
    say(`${job.done} ${t("backup.pvAdded", { n: r.added })}`);
  }

  // The safety copies, named by the time each was made: the two usual ones, and any that had to give way.
  async function paintUndo() {
    const [yesterday, before, kept] = await Promise.all([safety.read("yesterday"), safety.read("before"), safety.keptCopies()]);
    const rows = [
      yesterday ? button(t("backup.undoDay", { when: when(yesterday.at) }), 'data-bk-undo="yesterday"') : "",
      before ? button(t("backup.undoBefore", { when: when(before.at) }), 'data-bk-undo="before"') : "",
      ...kept.map((c) => `${button(t("backup.undoKept", { when: when(c.at) }), `data-bk-undo="${esc(c.id)}"`)}${
        c.from === "before" ? "" : ` ${button(t("backup.drop", { when: when(c.at) }), `data-bk-drop="${esc(c.id)}"`)}`}`),
    ].filter(Boolean);
    // The copy from before the start that could not read the setup.
    const good = store.get("damaged") ? kept.find((c) => c.from === "damaged") || (yesterday && yesterday.at < safety.damagedAt(store) ? yesterday : null) : null;
    const day = (yesterday && yesterday.day) || safety.trouble.keptDay;
    const noCopy = !day ? t("backup.noCopyNone") : t(safety.trouble.room ? "backup.noCopyRoom" : "backup.noCopy", { day });
    el("#bk-undo").innerHTML = [
      store.get("restoring") ? `<p class="hint" role="alert">${esc(t("backup.half"))}</p>` : "",
      safety.trouble.failed ? `<p class="hint" role="alert">${esc(noCopy)}</p>` : "",
      good ? `<p class="hint" role="alert" data-bk-damaged>${esc(t("backup.damaged", { when: when(good.at) }))}</p>
        ${actions(button(t("backup.keepNow"), "data-bk-keep"))}` : "",
      rows.length ? `<div class="wl-tools">${rows.join("")}</div>` : "",
    ].join("");
  }

  async function askUndo(id) {
    endFlow();
    endPick();
    const at = turn;
    const [copy, before] = await Promise.all([safety.read(id), safety.read("before")]);
    if (!copy) { await paintUndo(); return; }
    let now;
    try { now = await backup.currentCounts(); } catch (err) { say(t("backup.phoneUnread")); return; }
    if (at !== turn) return;
    undoId = id;
    holdUpdate(true);
    box.innerHTML = `<p class="hint" role="alert">${esc(t("backup.undoAsk", { when: when(copy.at) }))}</p>
      ${before && id !== "before" ? `<p class="hint">${esc(t("backup.dropsBefore"))}</p>` : ""}
      ${table([[t("backup.now"), now], [t("backup.inCopy"), backup.copyCounts(copy)]])}
      ${actions(button(t("backup.goBack"), "data-bk-go", true), button(t("backup.cancel"), "data-bk-no"))}`;
    say(t("backup.nothingYet"));
    box.querySelector("[data-bk-no]").focus();
  }

  async function askDrop(id) {
    endFlow();
    endPick();
    const copy = await safety.read(id);
    if (!copy) { await paintUndo(); return; }
    dropId = id;
    box.innerHTML = `<p class="hint" role="alert">${esc(t("backup.dropAsk", { when: when(copy.at) }))}</p>
      ${actions(button(t("backup.dropYes"), "data-bk-drop-yes"), button(t("backup.cancel"), "data-bk-no", true))}`;
    say(t("backup.nothingYet"));
    box.querySelector("[data-bk-no]").focus();
  }

  el("[data-bk-save]").addEventListener("click", () => { endPick(); endFlow(); say(""); showCode(); });

  const choose = (input, check) => input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    input.value = "";
    endFlow();
    endPick();
    if (!file) return;
    if (file.size > MAX_FILE) { say(t("backup.tooLarge")); return; }
    try { picked = { bytes: new Uint8Array(await file.arrayBuffer()), check }; } catch (err) { say(t("backup.unreadable")); return; }
    await read(null);
  });
  choose(el("[data-bk-file]"), false);
  choose(el("[data-bk-check]"), true);

  sec.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || !sec.contains(b)) return;
    const has = (name) => b.hasAttribute(name);
    if (has("data-bk-stop")) { endFlow(); say(t("backup.stopped")); }
    else if (has("data-bk-stored")) { say(""); await typeBack(); }
    else if (has("data-bk-again") || has("data-bk-code-back")) { say(""); showCode(); }
    else if (has("data-bk-own")) { code = ""; say(""); ownPhrase(); }
    else if (has("data-bk-lock")) await makeFile(b);
    else if (has("data-bk-share")) await share();
    else if (has("data-bk-open") && picked) {
      b.disabled = true;
      say(t("backup.opening"));
      await read(box.querySelector("[data-bk-pass]").value);
      b.disabled = false;
    } else if (has("data-bk-no")) { endPick(); say(t("backup.stopped")); }
    else if (has("data-bk-go")) await replace(b);
    else if (has("data-bk-pv-add") && held) await addPrivate(b);
    else if (has("data-bk-pv-skip") && held) leaveOut();
    else if (has("data-bk-reload")) location.reload();
    else if (has("data-bk-keep")) { store.remove("damaged"); await paintUndo(); }
    else if (has("data-bk-undo")) await askUndo(b.getAttribute("data-bk-undo"));
    else if (has("data-bk-drop")) await askDrop(b.getAttribute("data-bk-drop"));
    else if (has("data-bk-drop-yes") && dropId) {
      const gone = await safety.removeKept(dropId);
      endPick();
      say(t(gone ? "backup.dropped" : "backup.dropFailed"));
      await paintUndo();
    }
  });
  sec.addEventListener("change", (e) => {
    if (e.target.matches("[data-bk-pv]")) flow.querySelector("[data-bk-pvbox]").innerHTML = e.target.checked ? pinField("data-bk-pin", t("backup.pvPin")) : "";
    if (!e.target.matches("[data-bk-reveal]")) return;
    const type = e.target.checked ? "text" : "password";
    (flow.contains(e.target) ? flow : box).querySelectorAll("input[data-bk-a], input[data-bk-b], input[data-bk-pass]").forEach((i) => { i.type = type; });
  });
  sec.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !e.target.matches("input[data-bk-a], input[data-bk-b], input[data-bk-pass], input[data-bk-pin], input[data-bk-pin2]")) return;
    e.preventDefault();
    const main = e.target.closest("#bk-flow, #bk-preview").querySelector("button.btn");
    if (main && !main.disabled) main.click();
  });

  paintUndo().catch(() => {});
}
