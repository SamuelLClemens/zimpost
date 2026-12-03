// POST /api/holidays: Jewish holidays, Israeli national days, Rosh Chodesh and the weekly Torah
// portion for one Gregorian year, from Hebcal's public service (www.hebcal.com, no key). The body
// holds only { year, il } (il true for the Israel schedule). No place and nothing personal is sent
// to Hebcal, and nothing is stored, cached or logged here. Data by Hebcal.com, shown with credit.
import { guard, json } from "../_lib/guard.js";

const HOST = "https://www.hebcal.com/hebcal";
const TIMEOUT_MS = 10000;
const MAX_TEXT = 1024 * 1024;
const KEEP = new Set(["holiday", "parashat", "roshchodesh"]);

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const { year, il } = gate.body;
  if (!Number.isInteger(year) || year < 1900 || year > 2100 || typeof il !== "boolean") return json({ error: "bad_request" }, 400);
  const url = `${HOST}?v=1&cfg=json&maj=on&min=on&mod=on&nx=on&mf=on&ss=on&s=on&year=${year}&month=x&i=${il ? "on" : "off"}`;
  const timer = new AbortController();
  const stop = setTimeout(() => timer.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: timer.signal, headers: { accept: "application/json" }, cf: { cacheTtl: 86400, cacheEverything: true } });
    if (!res.ok) return json({ error: "fetch_failed" }, 502);
    const text = await res.text();
    if (text.length > MAX_TEXT) return json({ error: "too_big" }, 502);
    const data = JSON.parse(text);
    const items = (Array.isArray(data.items) ? data.items : [])
      .filter((i) => i && KEEP.has(i.category) && /^\d{4}-\d{2}-\d{2}$/.test(i.date || ""))
      .map((i) => ({ date: i.date, title: String(i.title || "").slice(0, 120), hebrew: String(i.hebrew || "").slice(0, 120), category: i.category, subcat: i.subcat || "", yomtov: Boolean(i.yomtov) }));
    return json({ year, il, items });
  } catch (err) {
    return json({ error: "fetch_failed" }, 502);
  } finally {
    clearTimeout(stop);
  }
}
