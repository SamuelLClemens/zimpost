// Moon phase for a calendar day, computed on the phone from the mean synodic month (no network).
// Reference new moon: 2000-01-06 18:14 UTC. The real phase drifts from this mean by up to about
// 14 hours, so the principal phases (new, first quarter, full, last quarter) can be a day early or
// late. The card says "approximate" next to the moon. The phase is taken at local noon of the day.
const SYNODIC = 29.530588853;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY = 86400000;
const NAMES = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
const GLYPHS = ["\u{1F311}", "\u{1F312}", "\u{1F313}", "\u{1F314}", "\u{1F315}", "\u{1F316}", "\u{1F317}", "\u{1F318}"];

// A principal phase (new, first quarter, full, last quarter) is named only on the day nearest to it,
// within 0.9 day of the mean time; the days between are crescent or gibbous by side.
const QUARTER = SYNODIC / 4;

// ds is a local "YYYY-MM-DD". Returns { age (days), fraction (0..1 of the cycle), lit (0..1), index (0..7), name, glyph }.
export function moonOn(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  const noon = new Date(y, m - 1, d, 12).getTime();
  const cycles = (noon - REF_NEW_MOON) / DAY / SYNODIC;
  const fraction = cycles - Math.floor(cycles);
  const age = fraction * SYNODIC;
  const nearest = Math.round(age / QUARTER); // 0..4, where 4 is the next new moon
  const principal = Math.abs(age - nearest * QUARTER) <= 0.9;
  const index = principal ? (nearest * 2) % 8 : Math.floor(age / QUARTER) * 2 + 1;
  return {
    age,
    fraction,
    lit: (1 - Math.cos(2 * Math.PI * fraction)) / 2,
    index,
    name: NAMES[index],
    glyph: GLYPHS[index],
  };
}
