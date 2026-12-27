// The sky header (ZP-RD2-1): a real sky photo behind the weekday on Today, one of four (sunrise, day, sunset, night).
// Which one comes from the sky sums for the saved place (skyline-calc.js); with no saved place the phone's clock
// says day or night. The photos are files of the app (site/img/sky/, sources and licences in docs/sky-photos.md): no
// network call to anyone else, no location request, nothing stored. A photo that cannot load is left out and the
// panel stays dark ink with white words. The change is a fade; with reduced motion it is a plain swap (today.css).

const STATES = ["sunrise", "day", "sunset", "night"];
const FADE_MS = 700;
const MIN = 60 * 1000;
const srcOf = (state) => `img/sky/sky-${state}.jpg`;

// The two rules below are pure. They stand here, not in skyline-calc.js, so that the header on Today does not bring the
// sun and moon sums into the start code (ENG-1); those arrive with the Dayline or the ring.
// The sky picture of the header (ZP-RD2-1) for one model: "sunrise" from 30 minutes before the sun comes up to 45
// minutes after, "sunset" from 45 minutes before it goes down to 30 minutes after, else "day" or "night". In the night
// kind `rise` is the next sunrise and `set` the last sunset. Polar day is "day", polar night is "night".
export function skyState(m) {
  if (m.kind === "polar-day") return "day";
  if (m.kind === "polar-night") return "night";
  if (m.kind === "day") {
    if (m.now - m.rise <= 45 * MIN) return "sunrise";
    if (m.set - m.now <= 45 * MIN) return "sunset";
    return "day";
  }
  if (m.rise - m.now <= 30 * MIN) return "sunrise";
  if (m.now - m.set <= 30 * MIN) return "sunset";
  return "night";
}
// Without a saved place only the phone's clock is known: day from 6 to 18, else night (no sunrise or sunset is claimed).
export const clockSky = (hour) => (hour >= 6 && hour < 18 ? "day" : "night");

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
