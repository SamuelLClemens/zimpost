// Privacy page (ZP2-7). DRAFT: the wording that carries legal weight is not final (docs/privacy-notes.md
// lists the options). Every sentence below describes what the code does today and was read from it:
// js/lib/api.js (what a call sends), functions/api/*.js (what the server does), js/lib/secrets.js and
// js/lib/private-vault.js (what stays on the phone). Words come from strings/en.json through t().
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

const DEVICE = ["privacy.dev1", "privacy.dev2", "privacy.dev3", "privacy.dev4", "privacy.dev5", "privacy.dev6", "privacy.tales"];
const SERVER = ["privacy.srv1", "privacy.srv2", "privacy.srv3", "privacy.srv4", "privacy.srv5", "privacy.srv6"];
const OUTSIDE = ["privacy.out01", "privacy.out02", "privacy.out03", "privacy.out04", "privacy.out05", "privacy.out06", "privacy.out07", "privacy.out08",
  "privacy.out09", "privacy.out10", "privacy.out11", "privacy.out12", "privacy.out13", "privacy.out14", "privacy.out16", "privacy.out15"];
const NOT = ["privacy.not1", "privacy.not2", "privacy.not3"];
const OPEN = ["privacy.open1", "privacy.open2", "privacy.open3", "privacy.open4"];

const list = (keys) => `<ul>${keys.map((k) => `<li>${esc(t(k))}</li>`).join("")}</ul>`;
const section = (head, body) => `<section class="card"><h2>${esc(t(head))}</h2>${body}</section>`;

export function render(root) {
  root.dataset.screen = "privacy";
  root.innerHTML = `
    <section class="card"><p><strong>${esc(t("privacy.draft"))}</strong></p><h1>${esc(t("privacy.title"))}</h1><p>${esc(t("privacy.intro"))}</p></section>
    ${section("privacy.hDevice", list(DEVICE))}
    ${section("privacy.hServer", `<p>${esc(t("privacy.serverIntro"))}</p>${list(SERVER)}`)}
    ${section("privacy.hOutside", list(OUTSIDE))}
    ${section("privacy.hNot", list(NOT))}
    ${section("privacy.hOpen", `<p>${esc(t("privacy.openIntro"))}</p>${list(OPEN)}`)}
    <p><a class="btn-quiet" href="#/more">${esc(t("privacy.back"))}</a></p>`;
}
