// Settings > Calendars and Settings > App key. The owner pastes the links and the key here; they are
// kept on this phone only (js/lib/secrets.js). The screen never shows a saved value back: it shows only
// that one is set and, for a link, its host.
import * as secrets from "../lib/secrets.js";
import { SOURCES, ALLOWED_HOSTS, forget } from "../lib/calendar-sources.js";
import { esc } from "../lib/dom.js";

export function secretsHtml() {
  const rows = SOURCES.map((s) => `
    <form class="field" data-source="${esc(s.id)}" novalidate>
      <label for="link-${esc(s.id)}">${esc(s.label)}: Show only</label>
      <p class="hint" data-status role="status"></p>
      <input id="link-${esc(s.id)}" name="link" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste the secret calendar link">
      <p class="cal-form-actions"><button class="btn" type="submit">Save link</button> <button class="btn-quiet" type="button" data-remove>Remove</button></p>
    </form>`).join("");
  return `
    <section class="card" id="calendars">
      <h2 class="cal-form-title">Calendars</h2>
      <p class="hint">Paste the secret link of each calendar you want to see on the calendar card. Read only, and it can be a few hours behind. A link is a secret: anyone who has it can read that calendar. It stays on this phone and is never shown again.</p>
      ${rows}
    </section>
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
  for (const form of root.querySelectorAll("form[data-source]")) {
    const id = form.dataset.source;
    const input = form.elements.link;
    const status = form.querySelector("[data-status]");
    const paint = () => {
      const host = secrets.linkHost(id);
      status.textContent = host ? `Saved. Host: ${host}.` : "Not set.";
      form.querySelector("[data-remove]").hidden = !host;
    };
    watch(form, input);
    paint();
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) { status.textContent = "Paste the link first."; return; }
      let url = null;
      try { url = new URL(value); } catch (err) { url = null; }
      if (!url || url.protocol !== "https:") { status.textContent = "That is not a secure link (it must start with https)."; return; }
      if (!ALLOWED_HOSTS.includes(url.hostname)) {
        status.textContent = `The host ${url.hostname} is not allowed. Allowed: ${ALLOWED_HOSTS.join(", ")}.`;
        return;
      }
      secrets.setLink(id, value);
      forget(id);
      input.value = "";
      delete form.dataset.dirty;
      paint();
      status.textContent = `Saved. Host: ${url.hostname}.`;
    });
    form.querySelector("[data-remove]").addEventListener("click", () => {
      secrets.setLink(id, "");
      forget(id);
      input.value = "";
      delete form.dataset.dirty;
      paint();
    });
  }
  const keyForm = root.querySelector("form[data-key]");
  const keyInput = keyForm.elements.key;
  const keyStatus = keyForm.querySelector("[data-status]");
  const paintKey = () => {
    keyStatus.textContent = secrets.appKey() ? "A key is saved on this phone." : "Not set.";
    keyForm.querySelector("[data-remove]").hidden = !secrets.appKey();
  };
  watch(keyForm, keyInput);
  paintKey();
  keyForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = keyInput.value.trim();
    if (!value) { keyStatus.textContent = "Paste the key first."; return; }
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
