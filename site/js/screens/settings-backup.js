// Settings > Back up everything (ZP-B1). Save one file with all your data, or restore from one.
// The file stays on this phone: it goes to the share sheet or a download, and restore reads a file
// you pick. The app key and the secret calendar links are not in it (lib/backup.js).
import * as backup from "../lib/backup.js";
import { saveText, stamp } from "../lib/download.js";
import { esc } from "../lib/dom.js";
import * as store from "../lib/store.js";
import { isDay } from "../lib/export-due.js";
import { t } from "../lib/i18n.js";

const ROWS = [["pieces", "Pieces (notes, lists, budget and more)"], ["cards", "Cards on Home"], ["places", "Weather places"], ["calendars", "Calendars in your list"], ["settings", "Settings"]];

// The day of the last export: the one value the backup reminder counts from (lib/safety.js).
function lastHtml() {
  const day = store.get("lastExport");
  return esc(isDay(day) ? t("backup.last", { day }) : t("backup.never"));
}

export function backupHtml() {
  return `<section class="card" id="backup">
    <h2 class="pl-h">Back up everything</h2>
    <p class="hint">One file with your cards, notes, lists, voice notes, places, calendar list and settings. It stays on this phone unless you send it on. It does not hold the app key, the secret calendar links or your sign-ins.</p>
    <p class="hint">${esc(t("backup.readable"))}</p>
    <p class="hint" id="bk-last">${lastHtml()}</p>
    <div class="wl-tools">
      <button type="button" class="btn" data-bk-save>Save backup file</button>
      <label class="btn-quiet wl-file">Restore from a file<input type="file" accept="application/json,.json" data-bk-file class="sr-only"></label>
    </div>
    <div id="bk-preview"></div>
    <p class="hint" id="bk-status" role="status"></p>
  </section>`;
}

function table(now, next) {
  return `<table class="bk-table"><thead><tr><th scope="col">What</th><th scope="col">Now</th><th scope="col">In the file</th></tr></thead><tbody>${ROWS.map(([k, label]) =>
    `<tr><th scope="row">${esc(label)}</th><td>${now[k]}</td><td>${next[k]}</td></tr>`).join("")}</tbody></table>`;
}

export function bindBackup(root) {
  const sec = root.querySelector("#backup");
  if (!sec) return;
  const box = sec.querySelector("#bk-preview");
  const status = sec.querySelector("#bk-status");
  const input = sec.querySelector("[data-bk-file]");
  let pending = null;
  const say = (t) => { status.textContent = t; };

  sec.querySelector("[data-bk-save]").addEventListener("click", async () => {
    say("Preparing the file...");
    try {
      const report = {};
      const out = await saveText(`zimpost-backup-${stamp()}.json`, await backup.build({}, new Date(), report), "application/json");
      const all = !report.unread && !report.leftOut;
      if (all && (out === "shared" || out === "downloaded")) {
        store.set("lastExport", stamp());
        sec.querySelector("#bk-last").innerHTML = lastHtml();
      }
      if (out === "unshared") say(t("backup.notShared"));
      else if (out === "cancelled") say("Cancelled. No file was saved.");
      else if (report.unread) say("File ready, but it may be incomplete: your saved data could not be read. Close Zimpost, open it and back up again.");
      else if (report.leftOut) say(`File ready, without your ${report.leftOut} voice notes: with them it would be too large. They stay on this phone.`);
      else say("Backup file ready. Keep it somewhere safe; it holds everything you typed.");
    } catch (err) {
      say(err.why || "Could not make the backup file.");
    }
  });

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    input.value = "";
    pending = null;
    box.innerHTML = "";
    if (!file) return;
    if (file.size > backup.MAX_BYTES) { say("That file is too large to be a Zimpost backup. Nothing was changed."); return; }
    let res;
    try { res = backup.parse(await file.text()); } catch (err) { res = { ok: false, why: "That file could not be read. Nothing was changed." }; }
    if (!res.ok) { say(res.why); return; }
    pending = res.data;
    const now = await backup.currentCounts();
    box.innerHTML = `<p class="hint" role="alert">Replace everything on this phone with this file? This cannot be undone. Save a backup of the current data first if unsure. Voice notes already on this phone are kept.</p>${table(now, res.counts)}
      <p class="cal-form-actions"><button type="button" class="btn" data-bk-go>Replace with this file</button> <button type="button" class="btn-quiet" data-bk-no>Cancel</button></p>`;
    say("Nothing has been changed yet.");
    box.querySelector("[data-bk-no]").focus();
  });

  box.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-bk-no")) { pending = null; box.innerHTML = ""; say("Cancelled. Nothing was changed."); return; }
    if (!b.hasAttribute("data-bk-go") || !pending) return;
    b.disabled = true;
    say("Restoring...");
    let res;
    try { res = await backup.restore(pending); } catch (err) { res = { ok: false, why: "That file could not be restored. Nothing was changed." }; }
    pending = null;
    box.innerHTML = "";
    say(res.ok ? "Restored. If you use them, enter the app key and the secret calendar links again, and sign in to your calendars again." : res.why);
  });
}
