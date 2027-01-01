// Runs with: jsc -m scripts/test_wx_times.js. The weather card writes its times on this phone's clock, as the rest of
// Today does, also for a town in another zone: rain line and bars, ring hours, hour detail, sunrise, sunset and tides.
// A town in the phone's own zone reads as before. Made-up readings; no network.
import { rainSection } from "../site/js/lib/wx-rain.js";
import { makeFmt, next24h, ringSvg, hourDetail } from "../site/js/lib/wx-ui.js";
import { sunMoon } from "../site/js/lib/wx-sky.js";
import { daysSection } from "../site/js/widgets/weather.js";
import { sunTimes, nearestMinute } from "../site/js/lib/sun.js";
import { skyMarks } from "../site/js/lib/ring-calc.js";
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

  // Sunrise and sunset: one calculation and one rounding, as the ring and the Line. The Now line is on this phone's
  // clock; a day row is the town's day, so another zone's row is in the town's time and says so.
  const place = { name: "Testville", lat: 35.68, lon: 139.69 };
  const date = "2026-12-17";
  const st = sunTimes(date, place.lat, place.lon);
  const sun = sunMoon({ date }, place);
  const day = (ms) => new Date(nearestMinute(ms)).getDate() === 17 ? "" : `${new Date(nearestMinute(ms)).toLocaleDateString(undefined, { weekday: "short" })} `;
  const at = (ms) => long(nearestMinute(ms));
  ok(`${name}: Now line sunrise and sunset`, sun.includes(`Sunrise ${day(st.sunrise)}${at(st.sunrise)}`) && sun.includes(`Sunset ${day(st.sunset)}${at(st.sunset)}`), sun);
  const days = daysSection([{ date, code: 1 }], [], { open: new Set([date]), source: "average" }, fmt, utcOffset, place);
  const there = (ms) => new Date(nearestMinute(ms) + (h ? utcOffset * 1000 : 0)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", ...(h ? { timeZone: "UTC" } : {}) });
  ok(`${name}: day row sun times`, days.includes(`>${there(st.sunrise)}<`) && days.includes(`>${there(st.sunset)}`), days);
  ok(`${name}: day row says whose time it is`, days.includes("Testville local time") === (h !== 0), days);
  ok(`${name}: the day list says whose days it lists`, days.includes("Days are Testville") === (h !== 0), days);

  // Ring labels stay clear of the wedges (radius 106) and within 20 of the drawing (it overflows into the card margin), also "8:30am" for a half-hour town.
  const box = ring.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
  const bad = [...ring.matchAll(/class="wx-ring-lbl[^"]*" x="([\d.-]+)" y="([\d.-]+)" text-anchor="(start|middle|end)">([^<]+)</g)].filter((m) => {
    const x = Number(m[1]), y = Number(m[2]), w = m[4].length * 5.6 / 2, mid = x + ({ start: 1, middle: 0, end: -1 })[m[3]] * w;
    const dx = Math.max(mid - w - 140, 0, 140 - mid - w), dy = Math.max(y - 5 - 140, 0, 140 - y - 5);
    return Math.hypot(dx, dy) < 106 || mid - w < box[0] - 20 || mid + w > box[0] + box[2] + 20 || y - 5 < box[1] || y + 5 > box[1] + box[3];
  });
  ok(`${name}: the style sheet leaves the label anchor to the drawing`, !/\.wx-ring-lbl \{[^}]*text-anchor/.test(read("site/css/weather.css")));
  ok(`${name}: ring labels clear of the wedges`, !bad.length, bad.map((m) => m[4]).join(" "));

  // One high water three hours from the town's hour now running.
  const sea = seaSection({
    utcOffset, fetchedAt: now, waveHeight: 0.5,
    hourly: [0.1, 0.5, 0.8, 1, 0.8, 0.5].map((sl, i) => ({ t: town(nextHour + i * HOUR), sl })),
  }, { lat: 0, lon: 0 }, fmt);
  ok(`${name}: high water`, sea.includes(long(nextHour + 3 * HOUR)), sea);
}
// A year of sunrises and sunsets: the ring writes the same minute as the Line, the card and At a glance.
for (const [name, lat, lon] of [["Tokyo", 35.68, 139.69], ["Geneva", 46.2, 6.14], ["Delhi", 28.61, 77.21]]) {
  const bad = [];
  for (let i = 0; i < 365; i++) {
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const near = [-1, 0, 1].map((k) => sunTimes(new Date(Date.UTC(2026, 0, 1 + i + k)).toISOString().slice(0, 10), lat, lon));
    const m = skyMarks({ lat, lon, date }).sun;
    for (const [k, list] of [["sunrise", m.rises], ["sunset", m.sets]]) {
      const want = near.map((d) => { const x = new Date(nearestMinute(d[k])); return x.getHours() * 60 + x.getMinutes(); });
      if (want.includes(0)) want.push(1439); // a time that rounds up to midnight stays on its day as 23:59
      if (list.some((min) => !want.includes(min))) bad.push(`${date} ${k} ${list}`);
    }
  }
  ok(`${name}: the ring's minute is the Line's`, !bad.length, `${bad.length}: ${bad.slice(0, 3).join("; ")}`);
}
if (failed) throw new Error(`${failed} failed`);
