// Runs with: jsc -m scripts/test_wx_times.js. The weather card writes its times on this phone's clock, as the rest of
// Today does, also for a town in another zone: rain line and bars, ring hours, hour detail, sunrise, sunset and tides.
// A town in the phone's own zone reads as before. Made-up readings; no network.
import { rainSection } from "../site/js/lib/wx-rain.js";
import { makeFmt, next24h, ringSvg, hourDetail } from "../site/js/lib/wx-ui.js";
import { sunMoon, wxTime } from "../site/js/lib/wx-sky.js";
import { seaSection } from "../site/js/lib/wx-sea.js";

const pad = (n) => String(n).padStart(2, "0");
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const h12 = (ms) => {
  const d = new Date(ms), h = d.getHours(), m = d.getMinutes() ? `:${pad(d.getMinutes())}` : "";
  if (!m && h % 12 === 0) return h ? "noon" : "12am";
  return `${h % 12 || 12}${m}${h < 12 ? "am" : "pm"}`;
};
const long = (ms) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
let failed = 0;
function ok(label, pass, extra) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label, pass ? "" : String(extra)); }

const QUARTER = 15 * 60 * 1000, HOUR = 4 * QUARTER;
const fmt = makeFmt("c");
const now = Date.now();
const own = -new Date(now).getTimezoneOffset() * 60;

for (const h of [0, 8, -5, 5.5]) {
  const utcOffset = own + h * 3600;
  const town = (ms) => new Date(ms + utcOffset * 1000).toISOString().slice(0, 16); // the town's wall clock
  const name = `town ${h} h off`;

  const first = Math.floor(now / QUARTER) * QUARTER + QUARTER; // the end of the slot now running
  const t = Array.from({ length: 24 }, (_, i) => town(first + i * QUARTER));
  const p = t.map((_, i) => (i < 3 ? 0 : 1 + (i % 3) / 10));
  const rain = rainSection({ utcOffset, minutely: { t, p: { m: p } } }, fmt);
  const from = hhmm(first + 2 * QUARTER);
  ok(`${name}: rain line`, rain.includes(`Rain from ${from}`), rain);
  ok(`${name}: rain bar title`, rain.includes(`<title>${from} to ${hhmm(first + 3 * QUARTER)}:`), rain);

  const nextHour = Math.floor((now + utcOffset * 1000) / HOUR) * HOUR - utcOffset * 1000; // the town's hour now running
  const hourly = Array.from({ length: 30 }, (_, i) => ({ t: town(nextHour + i * HOUR), temp: 10, code: 1 }));
  const hours = next24h({ utcOffset, hourly });
  const ring = ringSvg(hours, "temp", 1, fmt, "Testville");
  ok(`${name}: ring hour titles`, ring.includes(`<title>${h12(nextHour)}:`), ring.slice(0, 400));
  ok(`${name}: ring picked hour`, ring.includes(`>${h12(nextHour + HOUR)}</text></svg>`), ring.slice(-200));
  const detail = hourDetail(hours[1], fmt);
  ok(`${name}: hour detail`, detail.includes(`<strong>${h12(nextHour + HOUR)}</strong>`), detail);

  const rise = now + HOUR, set = now + 9 * HOUR;
  const sun = sunMoon({ sunrise: town(rise), sunset: town(set) }, utcOffset);
  const at = (ms) => long(Math.floor(ms / 60000) * 60000);
  ok(`${name}: sunrise and sunset`, sun.includes(`Sunrise ${at(rise)}`) && sun.includes(`Sunset ${at(set)}`), sun);
  ok(`${name}: day row time`, wxTime(town(rise), utcOffset) === at(rise), wxTime(town(rise), utcOffset));

  // One high water three hours from the town's hour now running.
  const sea = seaSection({
    utcOffset, fetchedAt: now, waveHeight: 0.5,
    hourly: [0.1, 0.5, 0.8, 1, 0.8, 0.5].map((sl, i) => ({ t: town(nextHour + i * HOUR), sl })),
  }, { lat: 0, lon: 0 }, fmt);
  ok(`${name}: high water`, sea.includes(long(nextHour + 3 * HOUR)), sea);
}
if (failed) throw new Error(`${failed} failed`);
