// Which page shows which card (ZP-UI2). Today shows every card; the Calendar, Lists and More pages show a
// part of the stack, and the News card is drawn on Today and under the News tab. Used by the page
// builders (screens/pages.js) and by app search, so a result opens the page that holds the card.
export const CALENDAR = ["calendar", "mycal"];
export const LISTS = ["todo", "shopping", "notes"];
// Weather, glance and news live on Today and in the News tab; every other type, known or not, is under More.
export const ON_TODAY = ["weather", "glance", "news", ...CALENDAR, ...LISTS];

export function pageOf(type) {
  if (CALENDAR.includes(type)) return "/calendar";
  if (LISTS.includes(type)) return "/lists";
  if (type === "news") return "/news";
  if (type === "weather" || type === "glance") return "/";
  return "/more";
}
