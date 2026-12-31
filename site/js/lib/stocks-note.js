// Words under the stock graph and the age of readings (DS-2C). Pure; loaded with the Stocks card, not at start.
import { fmtPrice, rangeSvg, historySvg } from "./stocks-data.js";

// Readings older than a day are called old, so a saved screen never passes for a current one.
export const OLD_MS = 24 * 60 * 60 * 1000;
export const isOld = (fetchedAt, now = Date.now()) => fetchedAt > 0 && now - fetchedAt > OLD_MS;

const dateText = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const ymdText = (ymd) => { const ms = Date.parse(`${ymd}T00:00:00Z`); return Number.isFinite(ms) ? dateText(ms) : String(ymd); };

// The line under the graph: what it shows, its range, its date and its source. Plain facts, no judgement.
// Empty when there is no graph to describe.
export function chartNote(range, item, points, fetchedAt) {
  if (range === "day") {
    if (!rangeSvg(item)) return "";
    const ms = Number.isFinite(item.t) && item.t > 0 ? item.t * 1000 : fetchedAt;
    return `Day range ${fmtPrice(item.low)} to ${fmtPrice(item.high)}${ms ? `, ${dateText(ms)}` : ""}. Source: Finnhub.`;
  }
  if (!historySvg(points)) return "";
  const vals = points.map((p) => p[1]);
  return `Closing readings ${ymdText(points[0][0])} to ${ymdText(points[points.length - 1][0])}, from ${fmtPrice(Math.min(...vals))} to ${fmtPrice(Math.max(...vals))}. Source: Finnhub, kept on this phone.`;
}
