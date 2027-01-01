// The ring's look "Porcelain" (RING-2): original pictures under and over the drawn day, and the faces of the sun and
// the moon. The day itself is still drawn by the code. css/ring.css shows the pictures only while the ring says
// data-skin, which it says once every one of them is decoded; a picture that fails takes it away again and the flat ring
// and the flat moon stay. Which body shows (day or night) is for the media rules of css/ring.css alone, because "Dark by
// the sun" switches those (lib/sun-dark.js).

const at = (name) => new URL(`../../img/ring/${name}.webp`, import.meta.url).href;
// The body pictures are drawn on a ring of 375 px, whose outer radius is 155.5: its rim reaches 161.5.
const PICTURE = 375 / 155.5;
export const rim = (geo) => geo.R * (161.5 / 155.5);

const img = (cls, name) => `<img class="rg-skin ${cls}" alt="" decoding="sync" src="${at(name)}">`;
export const under = () => `<div class="rg-skin rg-shade"></div>${img("rg-skin-day", "body")}${img("rg-skin-night", "body-night")}`;
export const over = () => img("rg-light", "light");
export const faces = (id) => ({ sun: at("sun"), moon: at("moon"), id });

export function size(ring, geo) {
  ring.style.setProperty("--rg-skin", `${(geo.R * PICTURE).toFixed(2)}px`);
  ring.style.setProperty("--rg-rim", `${(rim(geo) * 2).toFixed(2)}px`);
}

// Kept over visits, so that Today opened again does not show the flat ring first.
let decoded = false;

// Dresses the ring under `root`. Returns the way to stop watching. A phone that asks for forced colours or more contrast
// keeps the flat ring.
export function dress(root) {
  const plain = window.matchMedia("(forced-colors: active), (prefers-contrast: more)");
  let broken = false;
  const set = () => root.toggleAttribute("data-skin", decoded && !broken && !plain.matches);
  const drop = () => { broken = true; decoded = false; set(); };
  const own = [...root.querySelectorAll("img.rg-skin")];
  for (const i of own) i.addEventListener("error", drop);
  const all = [...own, ...["sun", "moon"].map((name) => Object.assign(new Image(), { src: at(name) }))];
  set();
  Promise.all(all.map((i) => i.decode())).then(() => { if (!broken) { decoded = true; set(); } }, drop);
  plain.addEventListener("change", set);
  return () => plain.removeEventListener("change", set);
}
