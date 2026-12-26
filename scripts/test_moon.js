// Runs with: jsc -m scripts/test_moon.js. The moon's rise and set (ZP-START-1) against published almanac times,
// read on 2026-12-24 from timeanddate.com (moon pages of London, Sydney and Tromso, June and December 2026). Times are
// local; the second number of each row is that day's offset from UTC in hours. No network.
import { moonDay, sunDay, moonAlt, sunAlt } from "../site/js/lib/moon-calc.js";

const LON = { lat: 51.51, lon: -0.13 }, SYD = { lat: -33.87, lon: 151.21 }, TRO = { lat: 69.65, lon: 18.96 };
let failed = 0;
function ok(label, pass, extra) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label, pass ? "" : String(extra)); }

// [place, name, month, day, offset, moonrise, moonset]; "" = no such event that day.
const ROWS = [
  [LON, "London", 12, 4, 0, "02:56", "13:16"], [LON, "London", 12, 5, 0, "04:12", "13:31"], [LON, "London", 12, 6, 0, "05:28", "13:50"],
  [LON, "London", 12, 21, 0, "13:08", "05:07"], [LON, "London", 12, 24, 0, "16:07", "08:56"],
  [LON, "London", 6, 4, 1, "00:13", "07:50"], [LON, "London", 6, 6, 1, "00:54", "10:20"], [LON, "London", 6, 21, 1, "12:40", "00:34"], [LON, "London", 6, 24, 1, "16:23", "01:09"],
  [SYD, "Sydney", 12, 4, 11, "02:17", "15:29"], [SYD, "Sydney", 12, 21, 11, "17:05", "02:29"], [SYD, "Sydney", 12, 24, 11, "20:36", "05:12"],
  [SYD, "Sydney", 6, 4, 10, "20:00", "09:58"], [SYD, "Sydney", 6, 21, 10, "11:24", "23:38"], [SYD, "Sydney", 6, 24, 10, "12:43", "01:37"],
  [TRO, "Tromso", 12, 4, 1, "03:43", "11:39"], [TRO, "Tromso", 6, 6, 2, "02:48", "07:57"], [TRO, "Tromso", 6, 21, 2, "12:17", "00:37"],
  [LON, "London", 12, 30, 0, "", "11:09"], [LON, "London", 12, 17, 0, "11:55", ""], [LON, "London", 6, 18, 1, "08:32", ""],
];
const win = (month, day, off) => { const from = Date.UTC(2026, month - 1, day) - off * 3600000; return [from, from + 86400000]; };
const mins = (ms, from) => (ms - from) / 60000;
const toMin = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

let worst = 0;
for (const [p, name, month, day, off, rise, set] of ROWS) {
  const [from, to] = win(month, day, off);
  const got = moonDay(p.lat, p.lon, from, to);
  for (const [label, want, list] of [["rise", rise, got.rises], ["set", set, got.sets]]) {
    const id = `${name} ${day}/${month} moon${label}`;
    if (!want) { ok(`${id}: none`, list.length === 0, list.map((x) => mins(x, from))); continue; }
    // High latitudes move slowly across the horizon, so a small angle is many minutes.
    const limit = p === TRO ? 20 : 8;
    const off_ = list.length === 1 ? Math.abs(mins(list[0], from) - toMin(want)) : Infinity;
    if (p !== TRO) worst = Math.max(worst, off_);
    ok(`${id} ${want} within ${limit} min`, off_ <= limit, list.map((x) => `${Math.floor(mins(x, from) / 60)}:${Math.round(mins(x, from) % 60)}`));
  }
}
print("worst difference outside the far north, minutes:", worst.toFixed(1));

const flat = (m, d, off) => moonDay(TRO.lat, TRO.lon, ...win(m, d, off));
ok("Tromso 6 Dec: the moon never rises", flat(12, 6, 1).neverUp, JSON.stringify(flat(12, 6, 1)));
ok("Tromso 21 Dec: the moon never sets", flat(12, 21, 1).allUp, JSON.stringify(flat(12, 21, 1)));
ok("Tromso 4 Jun: the moon never rises", flat(6, 4, 2).neverUp, JSON.stringify(flat(6, 4, 2)));

// The sun: London around the winter solstice, rise about 08:05 and set about 15:55.
const [f, t] = win(12, 24, 0);
const s = sunDay(LON.lat, LON.lon, f, t);
ok("London 24 Dec sunrise near 08:06", Math.abs(mins(s.rises[0], f) - 486) <= 4, mins(s.rises[0], f));
ok("London 24 Dec sunset near 15:55", Math.abs(mins(s.sets[0], f) - 955) <= 4, mins(s.sets[0], f));
ok("noon sun is up and midnight sun is down", sunAlt(f + 12 * 3600000, LON.lat, LON.lon) > 10 && sunAlt(f, LON.lat, LON.lon) < -40, "");
ok("moon altitude is an angle", Math.abs(moonAlt(f, LON.lat, LON.lon)) <= 90, "");
ok("polar night: no sun", sunDay(TRO.lat, TRO.lon, ...win(12, 24, 1)).neverUp, "");

if (failed) throw new Error(failed + " failed");
