// An address that is not a page (ZP-RD1): says so in words and offers Home. Nothing is guessed or redirected.
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

export function render(root) {
  root.dataset.screen = "missing";
  root.innerHTML = `<section class="card page-empty"><svg class="page-stamp" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="28"/><circle cx="32" cy="32" r="21"/><path d="M20 38c4-8 8 8 12 0s8 8 12 0"/></svg><h2>${esc(t("shell.notFound"))}</h2><p class="hint">${esc(t("shell.notFoundHint"))}</p><a class="btn" href="#/" data-home="1">${esc(t("shell.home"))}</a></section>`;
}
