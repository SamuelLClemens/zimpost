// The sky header (ZP-RD2-1): a real sky photo behind the weekday on Today, one of four (sunrise, day, sunset, night).
// Which one comes from the sky sums for the saved place (skyline-calc.js); with no saved place the phone's clock
// says day or night. The photos are files of the app (site/img/sky/, sources and licences in docs/sky-photos.md): no
// network call to anyone else, no location request, nothing stored. A photo that cannot load is left out and the
// panel stays dark ink with white words. The change is a fade; with reduced motion it is a plain swap (today.css).
import { skyState, clockSky } from "./skyline-calc.js";

const STATES = ["sunrise", "day", "sunset", "night"];
const FADE_MS = 700;
const srcOf = (state) => `img/sky/sky-${state}.jpg`;

export function mount(head, { now = () => Date.now() } = {}) {
  const pic = head.querySelector(".skyhead-pic");
  let cur = "";
  const set = (state) => {
    if (!STATES.includes(state) || state === cur) return;
    cur = state;
    head.dataset.skystate = state;
    // A photo still on its way is out of date now; left in, an earlier one's load would later remove the newer one.
    for (const old of [...pic.children]) if (!old.hasAttribute("data-on")) old.remove();
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.addEventListener("load", () => {
      if (cur !== state || !img.isConnected) { img.remove(); return; }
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
    byClock: (hour = new Date(now()).getHours()) => set(clockSky(hour)),
  };
}
