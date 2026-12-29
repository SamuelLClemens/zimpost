// Games (GAMES-1): a list of games, each opened at its own address in a new tab, with no opener and no referrer.
import { esc } from "../lib/dom.js";
import { GAMES } from "../lib/games.js";
import { t } from "../lib/i18n.js";

const card = (g) => `<section class="card" data-game="${esc(g.id)}"><h2>${esc(g.name)}</h2><p>${esc(t(g.lineKey))}</p>
  <p><a class="btn" href="${esc(g.url)}" target="_blank" rel="noopener noreferrer">${esc(t("games.play", { name: g.name }))}</a></p></section>`;

export function render(root) {
  root.dataset.screen = "games";
  root.innerHTML = `
    <section class="card"><h1>${esc(t("shell.games"))}</h1><p class="hint">${esc(t("games.online"))}</p></section>
    ${GAMES.map(card).join("")}
    <div class="more-links"><a class="btn-quiet" href="#/more">${esc(t("privacy.back"))}</a></div>`;
}
