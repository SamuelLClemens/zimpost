// A readable date and time for a task row (ZP2-1): "Today 9:00", "Tomorrow", "Fri 9:00", "Mon 21 Dec".
// Words come from en.json through t(), weekday and month from the date helper (so the locale decides), and the
// clock from the same preference as every other time on the page (fmt-tap.js). Pure apart from reading that preference.
import * as log from "./cal-log.js";
import { t, d } from "./i18n.js";
import { timeText, prefs } from "./fmt-tap.js";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^\d{2}:\d{2}$/;

// date "YYYY-MM-DD" (or ""), time "HH:MM" (or ""), today "YYYY-MM-DD". "" when there is neither.
// brief: a far date without its weekday, for a narrow place (the Next tiles).
export function whenText(date, time, today, brief) {
  let day = "";
  if (DAY.test(date || "")) {
    if (date === today) day = t("today.dayToday");
    else if (date === log.addDays(today, 1)) day = t("today.dayTomorrow");
    else if (date > today && date <= log.addDays(today, 6)) day = d(log.dateOf(date), { weekday: "short" });
    else day = d(log.dateOf(date), { weekday: brief ? undefined : "short", day: "numeric", month: "short" });
  }
  const clock = HM.test(time || "") ? timeText(+time.slice(0, 2), +time.slice(3, 5), prefs().clock) : "";
  return [day, clock].filter(Boolean).join(" ");
}
