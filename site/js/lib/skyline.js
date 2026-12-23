// The Sky line (ZP-SKYLINE): a thin band on Today from sunrise to sunset with "now" marked; at night the band runs from
// sunset to the next sunrise and the moon, with its phase, marks "now". Everything is worked out on the phone from the
// saved place: no network call, no location request, nothing stored. The sun comes from lib/sun.js, the moon from
// lib/lunar.js (no second calculation here); the sums and words are in lib/skyline-calc.js. Self-contained, so the
// redesigned Home can move it as one piece: mount(host) draws into any element and cleans up when it leaves the page.
// Calm rules: no streak, no alarm colour; "now" is a shape and a word, not colour alone; still under reduced motion.
import { moonIcon } from "./line-icons.js";
import * as places from "./places.js";
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import { timeText, prefs } from "./fmt-tap.js";
import { model, words } from "./skyline-calc.js";

const MIN = 60 * 1000;
const finite = (x) => typeof x === "number" && Number.isFinite(x);

// ---- The page part -------------------------------------------------------------------------------------------------

// The saved place is the first place the person typed in Settings (places.js). Its time zone is the one its weather card
// last read (the reading keeps utc_offset_seconds); without a reading the phone's own zone is used.
const savedPlace = () => {
  const p = places.list().find((x) => x && finite(x.lat) && finite(x.lon));
  return p || null;
};
// The piece of the weather card that shows this place, or null.
function weatherPid(place) {
  const card = layout.cards().find((c) => c && c.type === "weather" && !c.removed && c.config && c.config.placeId === place.id);
  return card ? card.pieceId || `p-${card.cid}` : null;
}
async function offsetOf(pid) {
  try {
    const stored = await pieces.handle(pid, "weather", "doc").read();
    const off = stored && stored.rec && stored.rec.utcOffset;
    return finite(off) ? off : null;
  } catch (err) { return null; }
}

let live = 0; // bands drawn and not yet gone; the browser test reads it to prove no timer is left behind
export const active = () => live;

function markup() {
  return `<div class="sky-track" aria-hidden="true"><span class="sky-fill"></span><span class="sky-now"></span></div>
    <div class="sky-words" aria-hidden="true"><span class="sky-l"></span><span class="sky-c"></span><span class="sky-r"></span></div>`;
}

function paint(el, m) {
  const clock = prefs().clock;
  const w = words(m, (h, mi) => timeText(h, mi, clock));
  el.dataset.kind = m.kind;
  el.setAttribute("aria-label", w.aria);
  el.style.setProperty("--sky-at", String(m.frac));
  el.querySelector(".sky-l").textContent = w.l;
  el.querySelector(".sky-c").textContent = w.c;
  el.querySelector(".sky-r").textContent = w.r;
  const dot = el.querySelector(".sky-now");
  dot.innerHTML = m.kind === "night" || m.kind === "polar-night" ? moonIcon(m.moon.index) : "";
}

// Draws the band into `host` (an empty element). With no saved place nothing is drawn and the host takes no room.
// The band reserves its height before the first reading, so nothing moves when the zone arrives. It refreshes every
// minute and when the app comes back to the front, and removes its timer and listener when `host` leaves the page.
export function mount(host, { now = () => Date.now(), onModel = null } = {}) {
  const place = savedPlace();
  host.textContent = "";
  host.hidden = true;
  if (!place) return false;
  host.hidden = false;
  host.className = "sky";
  host.setAttribute("role", "img");
  host.setAttribute("data-no-units", ""); // the times are already written the way the person chose
  host.dataset.kind = "wait";
  host.innerHTML = markup();
  live += 1;
  let off = null;
  let timer = 0;
  let gone = false;
  let unwatch = null;
  // onModel(model): the sky header reads the same sums to pick its photo (lib/sky-head.js), so there is one calculation.
  const draw = () => {
    if (gone) return;
    const m = model({ lat: place.lat, lon: place.lon, utcOffset: off, now: now() });
    paint(host, m);
    if (onModel) onModel(m);
  };
  const end = () => {
    if (gone) return;
    gone = true; live -= 1;
    if (timer) clearInterval(timer);
    if (unwatch) unwatch();
    document.removeEventListener("visibilitychange", onShow);
  };
  const onShow = () => {
    if (!host.isConnected) { end(); return; }
    if (document.visibilityState === "visible") draw();
  };
  document.addEventListener("visibilitychange", onShow);
  timer = setInterval(() => { if (!host.isConnected) end(); else draw(); }, MIN);
  const pid = weatherPid(place);
  const reread = () => offsetOf(pid).then((o) => { if (!gone) { off = o; draw(); } });
  if (pid) {
    unwatch = pieces.watch(pid, reread);   // the weather card has read the zone: redraw
    reread();
  } else draw();
  return true;
}
