// Runs with: jsc -m scripts/test_glance.js. At a glance writes sun and rain times on this phone's clock, as Today does,
// also for a town in another zone, and rounds a sun time as the Line does. Made-up instants and readings; no network.
import * as i18n from "../site/js/lib/i18n.js";
import { glanceParts } from "../site/js/widgets/glance.js";
import { model, words } from "../site/js/lib/skyline-calc.js";

i18n.setStrings(JSON.parse(read("site/strings/en.json")));
const pad = (n) => String(n).padStart(2, "0");
const phone = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ownOffset = (ms) => -new Date(ms).getTimezoneOffset() * 60;
let failed = 0;
function ok(label, pass, extra) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label, pass ? "" : String(extra)); }
const part = (id, opts) => (glanceParts({ events: [], hasCalendars: false, now: new Date(), ...opts }).find((p) => p.id === id) || {}).text;

// Sun: a fortnight, so that both halves of a minute come up. The Line's words for the same town noon are the rule.
const TOWNS = [["Geneva", { lat: 46.2, lon: 6.14 }, 3600], ["Tokyo", { lat: 35.68, lon: 139.69 }, 32400]];
for (const [name, place, utcOffset] of TOWNS) {
  const bad = [];
  for (let d = 1; d <= 14; d++) {
    const noon = Date.UTC(2027, 0, d, 12, 0) - utcOffset * 1000;
    const w = words(model({ ...place, utcOffset, now: noon }), (hh, mm) => `${pad(hh)}:${pad(mm)}`);
    const got = part("sun", { rec: { utcOffset }, show: { showSun: true }, place, now: new Date(noon) });
    if (got !== `${w.l} · ${w.r}`) bad.push(`${got} | ${w.l} · ${w.r}`);
  }
  ok(`${name}: sun times equal the Line's, on this phone's clock`, !bad.length, bad.slice(0, 3).join("; "));
}

// Rain: dry for three quarter hours, then wet. The town's stamps are its own wall clock; the words are the phone's.
const QUARTER = 15 * 60 * 1000;
for (const h of [0, 8, -5]) {
  const now = Date.now();
  const utcOffset = ownOffset(now) + h * 3600;
  const first = Math.floor(now / QUARTER) * QUARTER + QUARTER; // the end of the slot now running
  const t = Array.from({ length: 24 }, (_, i) => new Date(first + i * QUARTER + utcOffset * 1000).toISOString().slice(0, 16));
  const p = t.map((_, i) => (i < 3 ? 0 : 1 + (i % 3) / 10));
  const got = part("rain", { rec: { utcOffset, minutely: { t, p: { m: p } } }, show: { showRain: true } });
  ok(`rain starts on the phone's clock, town ${h} h off`, got === `Rain from ${phone(first + 2 * QUARTER)}`, `${got} | ${phone(first + 2 * QUARTER)}`);
}
if (failed) throw new Error(`${failed} failed`);
