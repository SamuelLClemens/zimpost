// POST /api/placepic: one Wikimedia Commons photo for a place, for the news card (slice N2, design 5.3
// and 6.5). Body { place }: a name the owner typed, in this POST body only. Cloudflare asks the Commons
// API for it (so Wikimedia sees the name and Cloudflare's address, never the phone), takes the first
// landscape photo with an open licence, fetches the picture here and returns it as a small data URL
// with the author, the licence and the Commons page. The edge key is a SHA-256 of the name, kept one
// day. { picture: null } when nothing suitable is found. Nothing is logged.
import { guard, json } from "../_lib/guard.js";
import { fetchText, edgeCache, digest } from "../_lib/upstream.js";
import { cleanPlace } from "./places.js";
import { fetchImage, text } from "./daily.js";

export const TTL_S = 24 * 60 * 60;
const KEY = "https://zimpost-cache.invalid/placepic/v2/";
const HOST = "commons.wikimedia.org";
// Open licences only. "CC BY" and "CC BY-SA" end at a space or the end of the text (a version and a country may
// follow, as in "CC BY-SA 3.0 de"), so "CC BY-NC", "CC BY-ND" and "CC BY-NC-SA" are refused. "PD" stands alone or
// as "PD-old" and the like.
export const OPEN_LICENCE = /^(CC BY(-SA)?(\s|$)|CC0(\s|$)|Public domain|PD(-[\w-]+)?$)/i;
// These two licences require the author to be named; without one the picture is refused.
export const NEEDS_AUTHOR = /^CC BY(-SA)?(\s|$)/i;

export function apiUrl(place) {
  const q = new URLSearchParams({
    action: "query", generator: "search", gsrnamespace: "6", gsrsearch: `${place} filetype:bitmap`, gsrlimit: "8",
    prop: "imageinfo", iiprop: "url|mime|size|extmetadata", iiurlwidth: "640", iiextmetadatafilter: "Artist|LicenseShortName",
    format: "json", formatversion: "2",
  });
  return `https://${HOST}/w/api.php?${q.toString()}`;
}

// The best photo of an API answer: in search order, a landscape JPEG with an open licence. null if none.
export function pick(data) {
  const pages = data && data.query && Array.isArray(data.query.pages) ? data.query.pages : [];
  const ranked = pages.filter((p) => p && Array.isArray(p.imageinfo) && p.imageinfo[0]).sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const p of ranked) {
    const i = p.imageinfo[0];
    const meta = i.extmetadata || {};
    const licence = text(meta.LicenseShortName && meta.LicenseShortName.value, 40);
    const artist = text(meta.Artist && meta.Artist.value, 80);
    if (i.mime !== "image/jpeg" || !(i.width >= i.height) || !OPEN_LICENCE.test(licence) || typeof i.thumburl !== "string") continue;
    if (NEEDS_AUTHOR.test(licence) && !artist) continue;
    const title = typeof p.title === "string" ? p.title : "";
    return {
      src: i.thumburl, licence, artist,
      title: title.replace(/^File:/, "").slice(0, 120),
      page: title ? `https://${HOST}/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}` : "",
    };
  }
  return null;
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const place = cleanPlace(gate.body.place);
  if (!place) return json({ error: "bad_request" }, 400);
  const cache = edgeCache();
  const key = KEY + (await digest(place.toLowerCase()));
  const hit = await cache.get(key, TTL_S * 1000);
  if (hit && "picture" in hit) return json({ picture: hit.picture, fetchedAt: hit.fetchedAt, cached: true });
  const got = await fetchText(apiUrl(place), (u) => u.hostname === HOST, { accept: "application/json", max: 256 * 1024 });
  if (got.error || got.status !== 200) return json({ error: "fetch_failed" }, 502);
  let data = null;
  try { data = JSON.parse(got.text); } catch (err) { data = null; }
  // Commons answers 200 with an error body when its search is busy: that is not "no photo", and must not be kept a day.
  if (!data || data.error) return json({ error: "fetch_failed" }, 502);
  const chosen = pick(data);
  let picture = null;
  if (chosen) {
    const image = await fetchImage(chosen.src);
    if (image) { const { src, ...rest } = chosen; picture = { ...rest, image }; }
  }
  const fetchedAt = Date.now();
  await cache.put(key, { fetchedAt, picture }, TTL_S);
  return json({ picture, fetchedAt, cached: false });
}
