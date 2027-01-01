// Runs with: jsc -m scripts/test_skyline.js. The Sky line sums and words (ZP-SKYLINE) with fixed dates and places; no network.
// Made-up instants only. Places: Geneva (46.2, 6.14), Tromso (69.65, 18.96, polar), Sydney (-33.87, 151.21, a far zone).
import * as i18n from "../site/js/lib/i18n.js";
import { model, words, skyState, clockSky } from "../site/js/lib/skyline-calc.js";
import { sunTimes } from "../site/js/lib/sun.js";

i18n.setStrings(JSON.parse(read("site/strings/en.json")));
const fmt24 = (h, m) => String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
const GVA = { lat: 46.2, lon: 6.14 }, TRO = { lat: 69.65, lon: 18.96 }, SYD = { lat: -33.87, lon: 151.21 };
// What this phone's clock says at an instant, to the nearest minute, as the ring writes a sun time (ring-calc.js).
const phone = (ms) => { const d = new Date(Math.round(ms / 60000) * 60000); return fmt24(d.getHours(), d.getMinutes()); };
const ownOffset = (ms) => -new Date(ms).getTimezoneOffset() * 60;
const utc = (y, mo, d, h, mi) => Date.UTC(y, mo - 1, d, h, mi);
let failed = 0;
function ok(label, pass, extra) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label, pass ? "" : String(extra)); }

// Geneva, 2026-12-17: sunrise about 08:12 and sunset about 16:50 local (UTC+1).
const gday = sunTimes("2026-12-17", GVA.lat, GVA.lon);
ok("Geneva winter day is short and has both times", gday.sunrise !== null && (gday.sunset - gday.sunrise) / 3600000 > 8 && (gday.sunset - gday.sunrise) / 3600000 < 9, (gday.sunset - gday.sunrise) / 3600000);

// Day: noon in Geneva (11:00 UTC), place zone +1 h.
const noon = model({ ...GVA, utcOffset: 3600, now: utc(2026, 12, 17, 11, 0) });
ok("noon in Geneva is day, about the middle of the band", noon.kind === "day" && noon.frac > 0.4 && noon.frac < 0.6, JSON.stringify(noon));
const wn = words(noon, fmt24);
ok("day words: sunrise left, sunset right, now in the middle", wn.l === "Sunrise " + phone(noon.rise) && wn.r === "Sunset " + phone(noon.set) && wn.c === "Now " + phone(noon.now), JSON.stringify(wn));
ok("day text alternative holds both times and the share", wn.aria.includes(`Sunrise ${phone(noon.rise)}, sunset ${phone(noon.set)}. Now ${phone(noon.now)}, `) && / \d+ percent/.test(wn.aria), wn.aria);
// Just after sunrise and just before sunset: the ends of the band.
const early = model({ ...GVA, utcOffset: 3600, now: gday.sunrise + 60000 });
const late = model({ ...GVA, utcOffset: 3600, now: gday.sunset - 60000 });
ok("a minute after sunrise: day near 0", early.kind === "day" && early.frac < 0.01, early.frac);
ok("a minute before sunset: day near 1", late.kind === "day" && late.frac > 0.99, late.frac);

// Night after dusk (20:00 local = 19:00 UTC): the band runs from today's sunset to tomorrow's sunrise, with the moon.
const dusk = model({ ...GVA, utcOffset: 3600, now: utc(2026, 12, 17, 19, 0) });
ok("evening is night, the sunset side of the band", dusk.kind === "night" && dusk.frac > 0.1 && dusk.frac < 0.4 && dusk.set < dusk.now && dusk.rise > dusk.now, JSON.stringify(dusk));
const wd = words(dusk, fmt24);
ok("night words: sunset left, sunrise right, a moon phase named in the text", wd.l === "Sunset " + phone(dusk.set) && wd.r === "Sunrise " + phone(dusk.rise) && /Moon: /.test(wd.aria), JSON.stringify(wd));
// Over midnight: 00:30 local on the 18th is still the night that began on the 17th, and the day moves on.
const mid = model({ ...GVA, utcOffset: 3600, now: utc(2026, 12, 17, 23, 30) });
const aft = model({ ...GVA, utcOffset: 3600, now: utc(2026, 12, 18, 3, 0) });
ok("00:30 is night, later in the same band than 20:00", mid.kind === "night" && mid.frac > dusk.frac && Math.abs(mid.set - dusk.set) < 1, mid.frac + " " + dusk.frac);
ok("04:00 is night, later still; sunrise is the same instant", aft.kind === "night" && aft.frac > mid.frac && aft.frac < 1, aft.frac);
ok("the band is continuous over midnight (same sunset and sunrise)", Math.abs(mid.set - aft.set) < 1 && Math.abs(mid.rise - aft.rise) < 1);
ok("the next morning is day again", model({ ...GVA, utcOffset: 3600, now: utc(2026, 12, 18, 9, 0) }).kind === "day");

// Another zone: Sydney in December (UTC+11). It is 12:00 there at 01:00 UTC; the phone being elsewhere does not matter.
const syd = model({ ...SYD, utcOffset: 39600, now: utc(2026, 12, 17, 1, 0) });
ok("Sydney at its own noon is day", syd.kind === "day" && syd.frac > 0.4 && syd.frac < 0.65, JSON.stringify(syd));
const ws = words(syd, fmt24);
const hourAt = (ms) => new Date(ms + 39600000).getUTCHours();
ok("the sun times are Sydney's sun (rises about 05:40, sets about 20:05 there)", hourAt(syd.rise) === 5 && hourAt(syd.set) === 20, hourAt(syd.rise) + " " + hourAt(syd.set));
ok("and are written on this phone's clock", ws.l === "Sunrise " + phone(syd.rise) && ws.r === "Sunset " + phone(syd.set) && ws.c === "Now " + phone(syd.now), JSON.stringify(ws));
// A town an hour, and six hours, off this phone's clock: every written time still follows the phone.
for (const h of [-6, -1, 1, 6]) {
  const now = utc(2027, 1, 1, 11, 0);
  const far = model({ ...GVA, utcOffset: ownOffset(now) + h * 3600, now });
  const w = words(far, fmt24);
  const ends = far.kind === "day" ? [far.rise, far.set] : [far.set, far.rise];
  ok(`a town ${h} h off: both ends and now on the phone's clock`, w.l.endsWith(" " + phone(ends[0])) && w.r.endsWith(" " + phone(ends[1])) && w.c === "Now " + phone(now), JSON.stringify(w));
}
// The same instant, read as Geneva's zone label, names a different local day near midnight UTC: the place's day is used.
const edge = model({ ...SYD, utcOffset: 39600, now: utc(2026, 12, 17, 14, 30) }); // 01:30 on the 18th in Sydney
ok("Sydney 01:30 is night", edge.kind === "night", edge.kind);

// Polar: Tromso in December has no sunrise (polar night), in June no sunset (polar day).
ok("sunTimes is null in Tromso in December", sunTimes("2026-12-17", TRO.lat, TRO.lon).sunrise === null);
const pn = model({ ...TRO, utcOffset: 3600, now: utc(2026, 12, 17, 11, 0) });
ok("polar night: moon shown, no end times", pn.kind === "polar-night" && pn.rise === null && pn.set === null, JSON.stringify(pn));
const wpn = words(pn, fmt24);
ok("polar night words say so, give the moon and the time", /Polar night/.test(wpn.l) && wpn.r === pn.moon.name && /does not rise/.test(wpn.aria) && wpn.c === "Now " + phone(pn.now), JSON.stringify(wpn));
const pd = model({ ...TRO, utcOffset: 7200, now: utc(2026, 6, 21, 10, 0) });
ok("polar day: the sun stays up", pd.kind === "polar-day" && /does not set/.test(words(pd, fmt24).aria) && pd.frac > 0.45 && pd.frac < 0.55, JSON.stringify(pd));
// The southern hemisphere flips it: Antarctic base in December is polar day.
ok("south pole region in December is polar day", model({ lat: -80, lon: 0, utcOffset: 0, now: utc(2026, 12, 17, 12, 0) }).kind === "polar-day");

// The model never returns NaN or a position outside 0..1.
let bad = 0;
for (const place of [GVA, TRO, SYD]) for (let k = 0; k < 96; k++) {
  const m = model({ ...place, utcOffset: 0, now: utc(2026, 3, 20, 0, 0) + k * 15 * 60000 });
  if (!(m.frac >= 0 && m.frac <= 1)) bad++;
}
ok("every quarter hour of an equinox day gives a position in 0..1", bad === 0, bad);

// The sky picture of the header (ZP-RD2-1): one of four, from the same model.
const at = (ms) => skyState(model({ ...GVA, utcOffset: 3600, now: ms }));
ok("noon is the day picture, 20:00 and 04:00 the night picture", skyState(noon) === "day" && skyState(dusk) === "night" && skyState(aft) === "night", [skyState(noon), skyState(dusk), skyState(aft)].join());
ok("sunrise picture: from 30 minutes before the sun to 45 after", at(gday.sunrise - 29 * 60000) === "sunrise" && at(gday.sunrise + 44 * 60000) === "sunrise", at(gday.sunrise - 29 * 60000) + " " + at(gday.sunrise + 44 * 60000));
ok("outside that window it is night before and day after", at(gday.sunrise - 31 * 60000) === "night" && at(gday.sunrise + 46 * 60000) === "day", at(gday.sunrise - 31 * 60000) + " " + at(gday.sunrise + 46 * 60000));
ok("sunset picture: from 45 minutes before the sun goes to 30 after", at(gday.sunset - 44 * 60000) === "sunset" && at(gday.sunset + 29 * 60000) === "sunset", at(gday.sunset - 44 * 60000) + " " + at(gday.sunset + 29 * 60000));
ok("outside that window it is day before and night after", at(gday.sunset - 46 * 60000) === "day" && at(gday.sunset + 31 * 60000) === "night", at(gday.sunset - 46 * 60000) + " " + at(gday.sunset + 31 * 60000));
ok("polar day shows the day picture, polar night the night picture", skyState(pd) === "day" && skyState(model({ ...TRO, utcOffset: 3600, now: utc(2026, 12, 17, 11, 0) })) === "night");
let odd = 0;
for (const place of [GVA, TRO, SYD]) for (let k = 0; k < 96; k++) if (!["sunrise", "day", "sunset", "night"].includes(skyState(model({ ...place, utcOffset: 0, now: utc(2026, 3, 20, 0, 0) + k * 15 * 60000 })))) odd++;
ok("every quarter hour gives one of the four pictures", odd === 0, odd);
ok("no saved place: the clock says day from 6 to 18, else night", clockSky(6) === "day" && clockSky(17) === "day" && clockSky(18) === "night" && clockSky(5) === "night" && clockSky(0) === "night");
if (failed) throw new Error(`${failed} failed`);
