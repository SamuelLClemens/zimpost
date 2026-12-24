// "More cards" on Today (ZP-DESIGN2 tile rework): the tile grid shows the first few tiles (five on a phone with Weather
// full width, six on a wide screen) and folds the rest behind one button, so Today reads as the day first and the
// shelf second. A tile the person has opened stays shown. View only: nothing is stored, no card is removed or moved.
import { t } from "./i18n.js";

export function mount(stack, alive) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "more-cards";
  btn.hidden = true;
  btn.setAttribute("aria-expanded", "false");
  stack.after(btn);
  const wide = window.matchMedia ? window.matchMedia("(min-width: 900px)") : { matches: false };
  const sync = () => {
    if (!alive() || !stack.isConnected) { stack.removeEventListener("zp-tile", sync); return; }
    const limit = wide.matches ? 6 : 5;
    const all = stack.dataset.all === "1";
    const tiles = [...stack.querySelectorAll(".wcard")].filter((el) => !el.hidden && !el.classList.contains("is-quiet"));
    let extra = 0;
    tiles.forEach((el, i) => {
      const fold = i >= limit && el.dataset.collapsed === "1";
      if (fold) extra += 1;
      if (fold) el.dataset.extra = "1"; else delete el.dataset.extra;
    });
    btn.hidden = extra === 0 && !all;
    btn.textContent = all ? t("today.fewerCards") : t(extra === 1 ? "today.moreCard" : "today.moreCards", { n: extra });
    btn.setAttribute("aria-expanded", all ? "true" : "false");
  };
  btn.addEventListener("click", () => {
    if (stack.dataset.all === "1") delete stack.dataset.all; else stack.dataset.all = "1";
    sync();
  });
  stack.addEventListener("zp-tile", sync);
  if (wide.addEventListener) wide.addEventListener("change", sync);
  sync();
}
