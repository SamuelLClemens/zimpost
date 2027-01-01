// "How Today looks" (Settings): the ring or the line at the top of Today. The choice is one small value on this phone
// (lib/look.js); it is in the backup file and an update leaves it alone.
import * as look from "../lib/look.js";
import * as sunDark from "../lib/sun-dark.js";
import * as ringSwitches from "../lib/ring-switches.js";
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

const NAMES = { ring: "settings.lookRing", line: "settings.lookLine" };
const RING = { ringSun: "settings.ringSun", ringMoon: "settings.ringMoon", ringTemp: "settings.ringTemp", ringPlaces: "settings.ringPlaces" };
export const lookName = () => t(NAMES[look.get()]);

export function lookHtml() {
  const now = look.get();
  const button = (k) => `<button type="button" data-look-pick="${k}" aria-pressed="${k === now}">${esc(t(NAMES[k]))}</button>`;
  return `<section class="card" id="look"><h2 class="pl-h" id="look-h">${esc(t("settings.look"))}</h2>
    <p class="hint">${esc(t("settings.lookHint"))}</p>
    <div class="pl-add"><div class="cal-seg" role="group" aria-labelledby="look-h">${button("ring")}${button("line")}</div></div>
    <p class="hint" id="look-status" role="status"></p>
    <fieldset class="look-ring"><legend>${esc(t("settings.ringShows"))}</legend>${ringSwitches.SWITCHES.map((k) => `<label class="wl-show"><input type="checkbox" data-ring="${k}"${ringSwitches.on(k) ? " checked" : ""}> <span>${esc(t(RING[k]))}</span></label>`).join("")}</fieldset>
    <label class="wl-show"><input type="checkbox" id="sun-dark"${sunDark.get() ? " checked" : ""}> <span>${esc(t("settings.sunDark"))}</span></label>
    <p class="hint">${esc(t("settings.sunDarkHint"))}</p></section>`;
}

export function bindLook(root) {
  const card = root.querySelector("#look");
  card.querySelector("#sun-dark").addEventListener("change", (e) => sunDark.set(e.target.checked));
  card.addEventListener("change", (e) => { const k = e.target.dataset.ring; if (k) ringSwitches.set(k, e.target.checked); });
  card.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-look-pick]");
    if (!btn) return;
    look.set(btn.dataset.lookPick);
    for (const b of card.querySelectorAll("[data-look-pick]")) b.setAttribute("aria-pressed", String(b === btn));
    card.querySelector("#look-status").textContent = t("settings.lookSaved", { look: lookName() });
  });
}
