// What the two forms of the top of Today share (lib/dayline.js and lib/ring.js): the saved place, its weather card's
// last reading, and how a time, a length and a typed name are written. Read only: no network call, nothing stored.
import * as places from "./places.js";
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import { t } from "./i18n.js";
import { timeText, prefs } from "./fmt-tap.js";

const finite = (x) => typeof x === "number" && Number.isFinite(x);

// The saved place is the first place the person typed in Settings (places.js). Its time zone is the one its weather card
// last read; without a reading the phone's own zone is used.
export const savedPlace = () => places.list().find((x) => x && finite(x.lat) && finite(x.lon)) || null;
export function weatherPid(place) {
  const card = layout.cards().find((c) => c && c.type === "weather" && !c.removed && c.config && c.config.placeId === place.id);
  return card ? card.pieceId || `p-${card.cid}` : null;
}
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

// A title typed in a right-to-left language keeps its own direction inside the English words around it.
export const own = (text) => String.fromCharCode(0x2068) + text + String.fromCharCode(0x2069);
