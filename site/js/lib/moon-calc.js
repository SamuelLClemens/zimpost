// Where the sun and the moon are (ZP-START-1). Pure: no page, no storage, no clock. Low-precision series after
// J. Meeus, "Astronomical Algorithms": the main terms only, good to a few minutes at rise and set. Everything is
// worked out on the phone from the saved town; nothing is sent anywhere. Instants are ms, angles in degrees.
const RAD = Math.PI / 180;
const sin = (d) => Math.sin(d * RAD);
const cos = (d) => Math.cos(d * RAD);
const J2000 = Date.UTC(2000, 0, 1, 12);
const DAY = 86400000;
const STEP = 10 * 60000;
const EARTH_KM = 6378.14;

const daysSince = (ms) => (ms - J2000) / DAY;

// Ecliptic longitude and latitude to the altitude above the horizon at a place (no refraction, geocentric).
function altitude(ms, lat, lon, elon, elat) {
  const d = daysSince(ms);
  const eps = 23.439 - 0.0000004 * d;
  const ra = Math.atan2(sin(elon) * cos(eps) - Math.tan(elat * RAD) * sin(eps), cos(elon)) / RAD;
  const dec = Math.asin(sin(elat) * cos(eps) + cos(elat) * sin(eps) * sin(elon)) / RAD;
  const hour = 280.46061837 + 360.98564736629 * d + lon - ra;
  return Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(hour)) / RAD;
}

export function sunAlt(ms, lat, lon) {
  const d = daysSince(ms);
  const g = 357.529 + 0.98560028 * d;
  const elon = 280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g);
  return altitude(ms, lat, lon, elon, 0);
}

function moonAt(ms) {
  const d = daysSince(ms);
  const L = 218.3164477 + 13.17639648 * d;
  const D = 297.8501921 + 12.19074912 * d;
  const S = 357.5291092 + 0.98560028 * d; // the sun's anomaly
  const M = 134.9633964 + 13.06499295 * d; // the moon's anomaly
  const F = 93.272095 + 13.22935024 * d;
  const elon = L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(S) - 0.114 * sin(2 * F)
    + 0.059 * sin(2 * D - 2 * M) + 0.057 * sin(2 * D - S - M) + 0.053 * sin(2 * D + M) + 0.046 * sin(2 * D - S) - 0.041 * sin(S - M) - 0.035 * sin(D) - 0.031 * sin(S + M);
  const elat = 5.128 * sin(F) + 0.281 * sin(M + F) + 0.278 * sin(M - F) + 0.173 * sin(2 * D - F) + 0.055 * sin(2 * D - M + F) + 0.046 * sin(2 * D - M - F) + 0.033 * sin(2 * D + F);
  const km = 385001 - 20905 * cos(M) - 3699 * cos(2 * D - M) - 2956 * cos(2 * D) - 570 * cos(2 * M);
  return { elon, elat, km };
}

export function moonAlt(ms, lat, lon) {
  const m = moonAt(ms);
  return altitude(ms, lat, lon, m.elon, m.elat);
}

// Above zero while the upper edge of the moon shows: parallax, its own radius and 34 arc minutes of refraction.
function moonAbove(ms, lat, lon) {
  const m = moonAt(ms);
  const parallax = Math.asin(EARTH_KM / m.km) / RAD;
  return altitude(ms, lat, lon, m.elon, m.elat) - (0.7275 * parallax - 0.5667);
}
const sunAbove = (ms, lat, lon) => sunAlt(ms, lat, lon) + 0.833;

// The stretches of [from, to] in which `above` is over zero, found by 10 minute steps and halving.
function stretches(above, lat, lon, from, to) {
  const up = [];
  const rises = [];
  const sets = [];
  let a = from;
  let va = above(a, lat, lon) > 0;
  let start = va ? from : null;
  while (a < to) {
    const b = Math.min(to, a + STEP);
    const vb = above(b, lat, lon) > 0;
    if (va !== vb) {
      let lo = a;
      let hi = b;
      while (hi - lo > 30000) {
        const mid = (lo + hi) / 2;
        if ((above(mid, lat, lon) > 0) === va) lo = mid; else hi = mid;
      }
      const at = Math.round((lo + hi) / 2);
      if (vb) { rises.push(at); start = at; } else { sets.push(at); up.push([start, at]); start = null; }
    }
    a = b;
    va = vb;
  }
  if (start !== null) up.push([start, to]);
  return { up, rises, sets, allUp: up.length === 1 && !rises.length && !sets.length, neverUp: !up.length };
}

// { up: [[from, to]], rises: [ms], sets: [ms], allUp, neverUp } inside the window. A day can lack a rise or a set,
// and the moon can set in the morning and rise again in the evening, so these are lists, not one pair.
export const moonDay = (lat, lon, from, to) => stretches(moonAbove, lat, lon, from, to);
export const sunDay = (lat, lon, from, to) => stretches(sunAbove, lat, lon, from, to);
