// What the two forms of the top of Today share (lib/dayline.js and lib/ring.js): the saved place, its weather card's
// last reading, and how a time, a length and a typed name are written. Read only: no network call, nothing stored.
import * as places from "./places.js";
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as calList from "./cal-list.js";
import { t } from "./i18n.js";
import { timeText, prefs } from "./fmt-tap.js";
import { weatherGap } from "./weather.js";
import { esc } from "./dom.js";

const finite = (x) => typeof x === "number" && Number.isFinite(x);

// The saved place is the first place the person typed in Settings (places.js). Its time zone is the one its weather card
// last read; without a reading the phone's own zone is used.
export const savedPlace = () => places.list().find((x) => x && finite(x.lat) && finite(x.lon)) || null;
const weatherCard = (place) => layout.cards().find((c) => c && c.type === "weather" && !c.removed && c.config && c.config.placeId === place.id);
export function weatherPid(place) {
  const card = weatherCard(place);
  return card ? card.pieceId || `p-${card.cid}` : null;
}
// The page of that card: where a tap on the weather icon goes (HEAD-1). "" without a card.
export function weatherHref(place) {
  const card = weatherCard(place);
  return card ? `#/c/${card.cid}` : "";
}
// The reason Today shows in place of the weather (lib/weather.js), and nothing when its card is hidden from Home.
export function gapFor(place) {
  const card = place && weatherCard(place);
  return card && !card.hidden ? weatherGap(place) : null;
}
export const gapHtml = (gap) => `${esc(t(gap.text))} <a class="wx-gap-go" href="#/settings" data-section="${gap.section}">${esc(t(gap.link))}</a>`;
// A tap on that link: Settings opens, and its section is unfolded and brought to the top once it is on screen.
export function openSection(id) {
  const until = Date.now() + 5000;
  const step = () => {
    const card = document.getElementById(id);
    if (!card || !card.getClientRects().length) { if (Date.now() < until) requestAnimationFrame(step); return; }
    card.querySelector('.fold-h[aria-expanded="false"]')?.click();
    card.scrollIntoView({ block: "start" });
    const head = card.querySelector("h2");
    if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
  };
  requestAnimationFrame(step);
}
const CLOUD = '<path d="M7 16a4 4 0 0 1-.5-8A6 6 0 0 1 18 7a4.5 4.5 0 0 1-.5 9z"/>';
const SKY = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  cloud: CLOUD,
  rain: `${CLOUD}<path d="M8 19l-1 2.5M13 19l-1 2.5M18 19l-1 2.5"/>`,
  snow: `${CLOUD}<path d="M8 20h.01M12 22h.01M16 20h.01"/>`,
  storm: `${CLOUD}<path d="M13 16l-3 4h3l-2 3"/>`,
};
// The weather icon by the names of weather.js describe(); partly cloudy and fog are drawn as a cloud.
export const skyIcon = (name) => `<svg class="li" viewBox="0 0 24 24" aria-hidden="true">${SKY[name] || CLOUD}</svg>`;
export async function readingOf(pid) {
  try { return await pieces.handle(pid, "weather", "doc").read(); } catch (err) { return null; }
}

export const clockWords = (min) => timeText(Math.floor(min / 60) % 24, min % 60, prefs().clock);
export function duration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return t("day.minutes", { m });
  return m ? t("day.hoursMinutes", { h, m }) : t("day.hours", { h });
}

// Minutes the town's clock is ahead of this phone's (below 0: behind).
export const zoneGap = (utcOffset, nowMs) => (finite(utcOffset) ? Math.round((utcOffset + new Date(nowMs).getTimezoneOffset() * 60) / 60) : 0);

// The calendar of a plan, as the Calendar screen colours it: a diary by its entry in the list, the person's own events
// ("Mine") and tasks in sunflower. `name` is typed by a person for a diary: it goes into the page as text only.
export function calendarOf(x) {
  if (x.task) return { colour: "sun", name: t("ring.tasks") };
  if (!x.source) return { colour: "sun", name: t("ring.mine") };
  const c = calList.get(x.source);
  return { colour: c ? c.colour : "slate", name: c ? c.name : "" };
}

// A title typed in a right-to-left language keeps its own direction inside the English words around it.
export const own = (text) => String.fromCharCode(0x2068) + text + String.fromCharCode(0x2069);
