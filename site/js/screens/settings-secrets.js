// Settings > Calendars (settings-calendars.js) and Settings > App key. The key is kept on this phone
// only (js/lib/secrets.js). The screen never shows a saved value back: only that one is set.
import * as secrets from "../lib/secrets.js";
import { flag, unlink, clearOnInput } from "../lib/field-error.js";
import { calendarsHtml, bindCalendars } from "./settings-calendars.js";

export function secretsHtml() {
  return `${calendarsHtml()}
    <section class="card" id="appkey">
      <h2 class="cal-form-title">App key</h2>
      <form class="field" data-key novalidate>
        <label for="app-key">App key</label>
        <p class="hint" data-status role="status"></p>
        <input id="app-key" name="key" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste the app key">
        <p class="hint">The same value as the APP_KEY secret in Cloudflare Pages. It lets this phone use the Zimpost server. Stored on this phone only.</p>
        <p class="cal-form-actions"><button class="btn" type="submit">Save key</button> <button class="btn-quiet" type="button" data-remove>Remove</button></p>
      </form>
    </section>`;
}

function watch(form, input) {
  input.addEventListener("input", () => {
    if (input.value) form.dataset.dirty = "1"; else delete form.dataset.dirty;
  });
}

export function bindSecrets(root) {
  bindCalendars(root);
  const keyForm = root.querySelector("form[data-key]");
  const keyInput = keyForm.elements.key;
  const keyStatus = keyForm.querySelector("[data-status]");
  const paintKey = () => {
    keyStatus.textContent = secrets.appKey() ? "A key is saved on this phone." : "Not set.";
    keyForm.querySelector("[data-remove]").hidden = !secrets.appKey();
  };
  watch(keyForm, keyInput);
  clearOnInput(keyForm);
  paintKey();
  keyForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = keyInput.value.trim();
    if (!value) { flag(keyInput, keyStatus, "Paste the key first."); return; }
    unlink(keyInput);
    secrets.setAppKey(value);
    keyInput.value = "";
    delete keyForm.dataset.dirty;
    paintKey();
  });
  keyForm.querySelector("[data-remove]").addEventListener("click", () => {
    secrets.setAppKey("");
    keyInput.value = "";
    delete keyForm.dataset.dirty;
    paintKey();
  });
}
