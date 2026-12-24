// What the sky outside looks like at one instant (ZP-START-1), from the hourly reading the weather card already holds.
// Pure: no page, no storage, no network. The caller passes rows that already hold the chosen source's values.
const finite = (x) => typeof x === "number" && Number.isFinite(x);
const HOUR = 3600000;

// { cloud: 0..1, kind: "clear" | "some" | "broken" | "overcast", fall: "" | "rain" | "snow", fog, storm, temp, code }
// or null when there is no hour for that instant. `utcOffset` is the forecast's, in seconds.
export function skyAt(hourly, utcOffset, ms) {
  if (!Array.isArray(hourly) || !finite(utcOffset)) return null;
  let row = null;
  for (const r of hourly) {
    if (!r || typeof r.t !== "string") continue;
    const at = Date.parse(`${r.t}:00Z`) - utcOffset * 1000;
    if (at <= ms && ms - at < HOUR) { row = r; break; }
  }
  if (!row) return null;
  const code = finite(row.code) ? row.code : null;
  const storm = code !== null && code >= 95;
  const snow = code !== null && ((code >= 71 && code <= 77) || code === 85 || code === 86);
  const rain = storm || (code !== null && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)));
  const fog = code === 45 || code === 48;
  if (!finite(row.cloud) && code === null) return null;
  // Falling water or fog means a covered sky, whatever the cloud figure says.
  let cloud = finite(row.cloud) ? Math.max(0, Math.min(1, row.cloud / 100)) : code === 3 ? 1 : code === 2 ? 0.5 : code === 1 ? 0.2 : 0;
  if (rain || snow || fog) cloud = Math.max(cloud, 0.85);
  const kind = cloud < 0.15 ? "clear" : cloud < 0.45 ? "some" : cloud < 0.85 ? "broken" : "overcast";
  const pct = finite(row.cloud) ? Math.round(Math.max(0, Math.min(100, row.cloud))) : Math.round(cloud * 100); // the reported figure, not the boosted layer
  return { cloud, pct, kind, fall: snow ? "snow" : rain ? "rain" : "", fog, storm, temp: finite(row.temp) ? row.temp : null, code };
}
