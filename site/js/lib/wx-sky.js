// Sky and air lines for the weather card, ported from Mekonging: sunrise and sunset, the moon phase
// (Meeus, "Astronomical Algorithms", chapter 49), air quality and the UV index with plain advice.
import { esc } from "./dom.js";
import { moonIcon } from "./line-icons.js";
import { ageText } from "./fresh.js";
import { phoneIso } from "./weather.js";
import { sunTimes, nearestMinute } from "./sun.js";

// A time of the place's wall clock, written on this phone's clock.
export function wxTime(iso, utcOffset) {
  if (!iso) return "N/A";
  return new Date(phoneIso(iso.slice(0, 16), utcOffset)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// A sun time, by the calculation and rounding of the ring and the Line (sun.js). With utcOffset: the place's clock.
export function sunClock(ms, utcOffset) {
  const there = Number.isFinite(utcOffset);
  return new Date(nearestMinute(ms) + (there ? utcOffset * 1000 : 0))
    .toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", ...(there ? { timeZone: "UTC" } : {}) });
}

export function wxDayDate(date) {
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export function fmtDaylight(sec) {
  if (sec == null) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return `${h} h ${m} min`;
}

// ---- Moon ----------------------------------------------------------------------

function lunarJDE(k, full) {
  const T = k / 1236.85;
  const r = Math.PI / 180;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T * T) * r;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T * T * T) * r;
  const F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T * T * T) * r;
  const O = (124.7746 - 1.56375588 * k + 0.0020672 * T * T) * r;
  const [a, b, c, d, e2, f2, g] = full
    ? [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209]
    : [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208];
  const corr = a * Math.sin(Mp) + b * E * Math.sin(M) + c * Math.sin(2 * Mp) + d * Math.sin(2 * F) +
    e2 * E * Math.sin(Mp - M) + f2 * E * Math.sin(Mp + M) + g * E * E * Math.sin(2 * M) -
    0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F) + 0.00056 * E * Math.sin(2 * Mp + M) -
    0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F) + 0.00038 * E * Math.sin(M - 2 * F) -
    0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(O);
  return 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T * T * T + corr;
}

function moonNow(ms) {
  const jd = ms / 86400000 + 2440587.5;
  let k = Math.floor((jd - 2451550.09766) / 29.530588861);
  if (lunarJDE(k, false) > jd) k -= 1;
  else if (lunarJDE(k + 1, false) <= jd) k += 1;
  const n0 = lunarJDE(k, false);
  const n1 = lunarJDE(k + 1, false);
  const fullJ = lunarJDE(k + 0.5, true);
  const f = jd < fullJ ? (0.5 * (jd - n0)) / (fullJ - n0) : 0.5 + (0.5 * (jd - fullJ)) / (n1 - fullJ);
  const nextFullJ = fullJ > jd ? fullJ : lunarJDE(k + 1.5, true);
  const W = 1 / 29.53;
  let ph;
  if (f < W || f > 1 - W) ph = ["New moon", 0];
  else if (Math.abs(jd - fullJ) < 1) ph = ["Full moon", 4];
  else if (Math.abs(f - 0.25) < W) ph = ["First quarter", 2];
  else if (Math.abs(f - 0.75) < W) ph = ["Last quarter", 6];
  else if (f < 0.25) ph = ["Waxing crescent", 1];
  else if (f < 0.5) ph = ["Waxing gibbous", 3];
  else if (f < 0.75) ph = ["Waning gibbous", 5];
  else ph = ["Waning crescent", 7];
  return {
    name: ph[0],
    icon: moonIcon(ph[1]),
    lit: Math.round(((1 - Math.cos(2 * Math.PI * f)) / 2) * 100),
    nextFull: new Date((nextFullJ - 2440587.5) * 86400000),
  };
}

export function sunMoon(today, place) {
  let sun = "";
  const st = today && place ? sunTimes(today.date, place.lat, place.lon) : null;
  if (st && st.sunrise !== null && st.sunset !== null) {
    // On this phone's clock; the weekday is added when that falls on another day than the town's date above.
    const here = (ms) => {
      const d = new Date(nearestMinute(ms));
      const same = d.getDate() === Number(today.date.slice(8));
      return `${same ? "" : `${d.toLocaleDateString(undefined, { weekday: "short" })} `}${sunClock(ms)}`;
    };
    const day = today.daylight ? `<span class="wx-muted"> · ${esc(fmtDaylight(today.daylight))} of daylight</span>` : "";
    sun = `<p class="wx-sun-line">🌅 Sunrise ${esc(here(st.sunrise))} · 🌇 Sunset ${esc(here(st.sunset))}${day}</p>`;
  }
  const m = moonNow(Date.now());
  const next = m.name === "Full moon" ? "" :
    ` · full moon ${esc(m.nextFull.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }))}`;
  return `<div class="wx-sun">${sun}<p class="wx-muted wx-moon-line">${m.icon} ${esc(m.name)} · ${m.lit}% lit${next}</p></div>`;
}

// ---- Air quality and UV --------------------------------------------------------

function aqiBand(aqi) {
  if (aqi <= 50) return ["Good", "good", "Air is clean: enjoy the outdoors."];
  if (aqi <= 100) return ["Moderate", "mod", "Fine for most; unusually sensitive people may take it easier."];
  if (aqi <= 150) return ["Unhealthy for sensitive groups", "usg",
    "Asthma, heart or lung conditions, children and the elderly should limit long or intense time outdoors."];
  if (aqi <= 200) return ["Unhealthy", "unhealthy", "Everyone may feel effects: limit prolonged exertion outdoors and consider a mask."];
  if (aqi <= 300) return ["Very unhealthy", "vunhealthy", "Health warning: avoid outdoor exertion and wear an N95/KN95 mask outside."];
  return ["Hazardous", "hazard", "Emergency conditions: stay indoors with air filtered where possible; wear an N95/KN95 outdoors."];
}

export function airBlock(air, online) {
  if (!air || air.aqi == null) {
    return `<p class="wx-muted">🌫️ ${online ? "Checking air quality..." : "Air quality loads when you are online."}</p>`;
  }
  const [label, cls, advice] = aqiBand(air.aqi);
  const pm = air.pm25 == null ? "" : ` · PM2.5 ${Math.round(air.pm25)} µg/m³`;
  return `<p class="aqi-line ${cls}"><span class="wx-dot" aria-hidden="true"></span>🌫️ Air quality: ${Math.round(air.aqi)} US AQI - ${esc(label)}${pm}</p>` +
    `<p class="wx-muted wx-small">${esc(advice)}</p>` +
    `<p class="wx-muted wx-small">Updated ${esc(ageText(air.fetchedAt))}</p>`;
}

function uvBand(uv) {
  if (uv < 3) return ["Low", "good", "Minimal sun protection needed for most people."];
  if (uv < 6) return ["Moderate", "mod", "Wear sunscreen, a hat and sunglasses; seek shade near midday."];
  if (uv < 8) return ["High", "usg", "Protection needed: SPF 30+, a hat, and shade between 11am and 3pm."];
  if (uv < 11) return ["Very high", "unhealthy", "Extra care: avoid the sun 11am to 4pm, use SPF 50+, cover up and re-apply often."];
  return ["Extreme", "hazard", "Avoid being outside in the middle of the day; full protection is essential."];
}

export function uvBlock(uv) {
  if (uv == null) return "";
  const [label, cls, advice] = uvBand(uv);
  return `<p class="aqi-line ${cls}"><span class="wx-dot" aria-hidden="true"></span>☀️ Sun index (UV): ${Math.round(uv)} - ${esc(label)}</p>` +
    `<p class="wx-muted wx-small">${esc(advice)}</p>`;
}
