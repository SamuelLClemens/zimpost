// When is the last backup export "over a month old"? Days are "YYYY-MM-DD" in local time.
// A missing, damaged or future day is not due: there is nothing to count from.
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

export const isDay = (v) => typeof v === "string" && DAY.test(v);

export function isDue(last, today) {
  if (!isDay(last) || !isDay(today)) return false;
  const [, y, m, d] = DAY.exec(last).map(Number);
  // The same day one month on; a shorter month ends on its last day (31 January: 28 or 29 February).
  const end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const limit = new Date(Date.UTC(y, m, Math.min(d, end))).toISOString().slice(0, 10);
  return today > limit;
}
