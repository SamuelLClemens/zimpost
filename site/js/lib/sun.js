// Sunset, nightfall, candle lighting and Havdalah, computed on the phone from the saved city's
// coordinates (the "Almanac for Computers" sunrise algorithm). Nothing is sent anywhere, so the
// place never leaves the device. Accuracy is about one to two minutes; times are shown in the
// phone's own time zone, so they are right while the phone is in or near the saved city.
// Defaults follow common practice: candle lighting 18 minutes before sunset, nightfall (Havdalah)
// when the sun is 8.5 degrees below the horizon. Communities differ: the card says so.
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const norm = (x, n) => ((x % n) + n) % n;

// Instant (ms) of the sun reaching `zenith` degrees on the given local date; null in polar day or night.
function solarEvent(ds, lat, lon, zenith, rising) {
  const [year, month, day] = ds.split("-").map(Number);
  const n1 = Math.floor((275 * month) / 9);
  const n2 = Math.floor((month + 9) / 12);
  const n3 = 1 + Math.floor((year - 4 * Math.floor(year / 4) + 2) / 3);
  const n = n1 - n2 * n3 + day - 30;
  const lngHour = lon / 15;
  const t = n + ((rising ? 6 : 18) - lngHour) / 24;
  const m = 0.9856 * t - 3.289;
  const l = norm(m + 1.916 * Math.sin(rad(m)) + 0.02 * Math.sin(rad(2 * m)) + 282.634, 360);
  let ra = norm(deg(Math.atan(0.91764 * Math.tan(rad(l)))), 360);
  ra += Math.floor(l / 90) * 90 - Math.floor(ra / 90) * 90;
  ra /= 15;
  const sinDec = 0.39782 * Math.sin(rad(l));
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.cos(rad(zenith)) - sinDec * Math.sin(rad(lat))) / (cosDec * Math.cos(rad(lat)));
  if (cosH > 1 || cosH < -1) return null;
  const h = (rising ? 360 - deg(Math.acos(cosH)) : deg(Math.acos(cosH))) / 15;
  const tt = h + ra - 0.06571 * t - 6.622;
  const ut = norm(tt - lngHour, 24);
  let ms = Date.UTC(year, month - 1, day) + ut * 3600000;
  const noon = Date.UTC(year, month - 1, day, 12) - lngHour * 3600000; // solar noon of that place, in UTC
  while (ms - noon > 12 * 3600000) ms -= 86400000;
  while (ms - noon < -12 * 3600000) ms += 86400000;
  return ms;
}

const SUNSET_ZENITH = 90.833; // centre of the sun at the horizon, with refraction
const NIGHTFALL_ZENITH = 98.5; // 8.5 degrees below the horizon

// Returns { sunrise, sunset, nightfall, candle } as instants in ms, any of them null in polar regions.
export function sunTimes(ds, lat, lon, candleMinutes = 18) {
  const sunset = solarEvent(ds, lat, lon, SUNSET_ZENITH, false);
  return {
    sunrise: solarEvent(ds, lat, lon, SUNSET_ZENITH, true),
    sunset,
    nightfall: solarEvent(ds, lat, lon, NIGHTFALL_ZENITH, false),
    candle: sunset === null ? null : sunset - candleMinutes * 60000,
  };
}

// A sun time is written to the nearest minute (the Line, At a glance; ring-calc.js minuteOn rounds the same way).
export const nearestMinute = (ms) => Math.round(ms / 60000) * 60000;

// utcOffset (seconds) shows the time in a place's own zone; without it, the device zone.
export function clock(ms, utcOffset) {
  if (ms === null || ms === undefined) return "";
  if (Number.isFinite(utcOffset)) {
    const d = new Date(ms + utcOffset * 1000);
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  }
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
