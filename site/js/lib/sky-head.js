// The sky header (ZP-RD2-1): a real sky photo behind the weekday on Today, for sunrise, day, sunset or night.
// Which one comes from the sky sums for the saved place (skyline-calc.js); with no saved place the phone's clock
// says day or night. The photos are files of the app (site/img/sky/, sources and licences in docs/sky-photos.md): no
// network call to anyone else, no location request, nothing stored. A photo that cannot load is left out and the
// panel stays dark ink with white words. The change is a fade; with reduced motion it is a plain swap (today.css).
import { skyState, clockSky } from "./skyline-calc.js";
import { picked } from "./sky-choice.js";

const STATES = ["sunrise", "day", "sunset", "night"];
const FADE_MS = 700;
const srcOf = (state) => `img/sky/${picked(state) || `sky-${state}`}.jpg`; // sunset and night can be chosen

export function mount(head, { now = () => Date.now() } = {}) {
  const pic = head.querySelector(".skyhead-pic");
  let cur = "";
  const set = (state) => {
    if (!STATES.includes(state) || state === cur) return;
    cur = state;
    head.dataset.skystate = state;
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.addEventListener("load", () => {
      if (cur !== state) { img.remove(); return; }
      for (const old of [...pic.children]) {
        if (old === img) continue;
        old.removeAttribute("data-on");
        setTimeout(() => old.remove(), FADE_MS);
      }
      img.setAttribute("data-on", "");
    });
    img.addEventListener("error", () => img.remove());
    img.src = srcOf(state);
    pic.append(img);
  };
  return {
    onModel: (m) => set(skyState(m)),
    byClock: () => set(clockSky(new Date(now()).getHours())),
  };
}
