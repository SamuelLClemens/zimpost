// A card on a page of its own (ZP-RD1): "#/c/<card id>". The same card code and storage as Today and the other pages,
// drawn alone and always open. Home returns to where it was left (see app.js). An id with no card says so in words.
import { renderStack } from "../lib/cards.js";
import { cardId } from "../lib/nav.js";
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import * as layout from "../lib/layout.js";

const back = () => `<a class="page-back" href="#/" data-home="1"><span aria-hidden="true">&lsaquo;</span> ${esc(t("shell.home"))}</a>`;

export function render(root, path) {
  const cid = cardId(path);
  root.dataset.screen = "card";
  const card = layout.cards().find((c) => c.cid === cid && !c.hidden && !c.removed);
  if (!card) {
    root.innerHTML = `${back()}<section class="card page-empty"><svg class="page-stamp" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="28"/><circle cx="32" cy="32" r="21"/><path d="M20 38c4-8 8 8 12 0s8 8 12 0"/></svg><h2>${esc(t("shell.cardGone"))}</h2><p class="hint">${esc(t("shell.cardGoneHint"))}</p><a class="btn" href="#/" data-home="1">${esc(t("shell.home"))}</a></section>`;
    return;
  }
  renderStack(root, (c) => c.cid === cid, { single: true });
  root.insertAdjacentHTML("afterbegin", back());
}
