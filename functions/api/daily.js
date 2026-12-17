// POST /api/daily: the picture of the day and "on this day" for the At a glance card. Both come from
// Wikimedia's public featured-content feed (Wikimedia Commons picture of the day, Wikipedia history).
// The answer is the same for everyone on a given date, so the body carries nothing personal (at most a
// date) and the phone never talks to Wikimedia itself: the picture is fetched here and returned as a
// small data URL. Cached at the edge for 6 hours. Attribution (artist, licence, file page) is returned
// for the card to show.
import { guard, json } from "../_lib/guard.js";
import { fetchText, edgeCache } from "../_lib/upstream.js";

export const TTL_S = 6 * 60 * 60;
const FEED = "https://api.wikimedia.org/feed/v1/wikipedia/en/featured/";
const MAX_IMAGE = 700 * 1024;
const TIMEOUT_MS = 8000;

const feedHost = (url) => url.hostname === "api.wikimedia.org";
const imageHost = (url) => url.hostname === "upload.wikimedia.org" || url.hostname === "thumb.wikimedia.org";

export const text = (v, n) => (typeof v === "string" ? v.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, n) : "");

// Today's date in UTC, or the date asked for when it is a real date within two days of today.
export function pickDate(asked, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  if (typeof asked !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(asked)) return today;
  const d = Date.parse(`${asked}T00:00:00Z`);
  if (!Number.isFinite(d) || new Date(d).toISOString().slice(0, 10) !== asked) return today;
  return Math.abs(d - Date.parse(`${today}T00:00:00Z`)) <= 2 * 86400000 ? asked : today;
}

// Keeps what the card shows: the picture's facts and at most five history lines. null when unusable.
export function clean(feed) {
  if (!feed || typeof feed !== "object") return null;
  const img = feed.image && typeof feed.image === "object" ? feed.image : null;
  const thumb = img && img.thumbnail && typeof img.thumbnail.source === "string" ? img.thumbnail.source : "";
  let picture = null;
  if (thumb) {
    let url = null;
    try { url = new URL(thumb); } catch (err) { url = null; }
    if (url && url.protocol === "https:" && imageHost(url)) {
      const page = typeof img.file_page === "string" && /^https:\/\/commons\.wikimedia\.org\//.test(img.file_page) ? img.file_page : "";
      picture = {
        src: thumb,
        title: text(img.title, 120).replace(/^File:/, ""),
        description: text(img.description && img.description.text, 240),
        artist: text(img.artist && img.artist.text, 80),
        licence: text(img.license && img.license.type, 40),
        page,
      };
    }
  }
  const history = (Array.isArray(feed.onthisday) ? feed.onthisday : [])
    .map((e) => ({ year: Number.isFinite(e && e.year) ? e.year : null, text: text(e && e.text, 200) }))
    .filter((e) => e.text && e.year !== null)
    .slice(0, 5);
  return picture || history.length ? { picture, history } : null;
}

function b64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// What the first bytes say a picture is: "image/jpeg", "image/png" or "image/webp", and only when that is the type
// the server declared. SVG, HTML, a mismatch, an empty body and a body over the cap give null.
export function sniff(bytes, type) {
  if (!bytes || !bytes.length || bytes.length > MAX_IMAGE) return null;
  const at = (i, list) => list.every((v, k) => bytes[i + k] === v);
  let seen = null;
  if (at(0, [0xff, 0xd8, 0xff])) seen = "image/jpeg";
  else if (at(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) seen = "image/png";
  else if (at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50])) seen = "image/webp";
  return seen && seen === type ? seen : null;
}

export async function fetchImage(src) {
  const timer = new AbortController();
  const stop = setTimeout(() => timer.abort(), TIMEOUT_MS);
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" || !imageHost(url) || url.port || url.username) return null;
    const res = await fetch(url.href, { signal: timer.signal, headers: { accept: "image/*" } });
    if (!res.ok) return null;
    // A redirect may only end on another Wikimedia image host.
    if (res.url) { const end = new URL(res.url); if (end.protocol !== "https:" || !imageHost(end)) return null; }
    const type = String(res.headers.get("content-type") || "").split(";")[0].trim();
    if (!/^image\/(jpeg|png|webp)$/.test(type)) return null;
    // A declared size over the cap is refused before the body is read.
    const declared = Number(res.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_IMAGE) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (!sniff(bytes, type)) return null;
    return `data:${type};base64,${b64(bytes)}`;
  } catch (err) {
    return null;
  } finally {
    clearTimeout(stop);
  }
}

export async function onRequest({ request, env, waitUntil }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const date = pickDate(gate.body.date);
  const key = `https://zimpost-cache.invalid/daily/v1/${date}`;
  const cache = edgeCache();
  const hit = await cache.get(key, TTL_S * 1000);
  if (hit) return json({ ...hit, cached: true });
  const path = date.replace(/-/g, "/");
  const got = await fetchText(`${FEED}${path}`, feedHost, { accept: "application/json", max: 2 * 1024 * 1024 });
  if (got.error || got.status !== 200) return json({ error: "fetch_failed" }, 502);
  let feed = null;
  try { feed = JSON.parse(got.text); } catch (err) { feed = null; }
  const kept = clean(feed);
  if (!kept) return json({ error: "fetch_failed" }, 502);
  let picture = null;
  if (kept.picture) {
    const image = await fetchImage(kept.picture.src);
    if (image) { const { src, ...rest } = kept.picture; picture = { ...rest, image }; }
  }
  const body = { date, picture, history: kept.history, fetchedAt: Date.now(), source: "wikimedia" };
  const put = cache.put(key, body, TTL_S);
  if (typeof waitUntil === "function") waitUntil(put); else await put;
  return json({ ...body, cached: false });
}
