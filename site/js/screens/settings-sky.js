// "Sky pictures" (Settings, HR-2): the picture for sunset and for night, shown by the ring and by the sky header
// (lib/sky-choice.js keeps the choice). "Usual" leaves each of the two with its own picture. The small pictures are
// the app's own files and load only when this part is scrolled near.
import * as choice from "../lib/sky-choice.js";
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

const LIGHTS = { sunset: "settings.skySunset", night: "settings.skyNight" };
const NAMES = {
  "sunset-denali": "settings.picDenali", "sky-sunset": "settings.picHarbour", "sunset-lake": "settings.picLake", "sunset-valley": "settings.picValley",
  "night-tatra": "settings.picTatra", "sky-night": "settings.picDesert", "night-joshua": "settings.picJoshua", "night-joshua-wide": "settings.picJoshuaWide",
};
export const skyName = () => t(choice.stamp().trim() ? "settings.skyOwn" : "settings.skyUsual");

export function skyHtml() {
  const group = ([light, words]) => {
    const now = choice.picked(light);
    const button = (name) => `<button type="button" class="sky-opt" data-sky-light="${light}" data-sky-pick="${name}" aria-pressed="${name === now}">${
      name ? `<img src="img/sky/${name}.jpg" alt="" width="160" height="100" loading="lazy" decoding="async">` : ""
    }<span>${esc(t(name ? NAMES[name] : "settings.skyUsual"))}</span></button>`;
    return `<h3 class="sky-h" id="sky-${light}-h">${esc(t(words))}</h3>
      <div class="sky-grid" role="group" aria-labelledby="sky-${light}-h">${["", ...choice.CHOICES[light]].map(button).join("")}</div>`;
  };
  return `<section class="card" id="skypic"><h2 class="pl-h">${esc(t("settings.sky"))}</h2>
    <p class="hint">${esc(t("settings.skyHint"))}</p>
    ${Object.entries(LIGHTS).map(group).join("")}
    <p class="hint" id="sky-status" role="status"></p></section>`;
}

export function bindSky(root) {
  const card = root.querySelector("#skypic");
  card.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sky-pick]");
    if (!btn) return;
    const light = btn.dataset.skyLight;
    choice.set(light, btn.dataset.skyPick);
    for (const b of card.querySelectorAll(`[data-sky-light="${light}"]`)) b.setAttribute("aria-pressed", String(b === btn));
    card.querySelector("#sky-status").textContent = t("settings.skySaved", { light: t(LIGHTS[light]), name: btn.textContent.trim() });
  });
}
