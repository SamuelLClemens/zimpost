// POST /api/pic: the publisher's own photo for one NASA story (PHOTOS-1, docs/news-design.md 5.3).
// Body { link }: the story link, never a picture address. The server finds that story in the NASA feed as it
// parsed it and picks the picture and its credit there. A picture goes out only when its own credit is "NASA"
// "NASA/<NASA centre>" or "NASA/<checked staff photographer>" and nothing in its caption or alternative text names another party. No credit, no photo.
// Answers the JPEG bytes with the credit in x-pic-credit, or { picture: null }. The bytes are kept at the edge
// for 24 hours under a digest of the picture address, refusals too. Nothing is logged.
import { guard, json } from "../_lib/guard.js";
import { FEEDS, FEED_HOSTS } from "../_lib/feeds.js";
import { plain, fetchText, fetchBytes, edgeCache, bytesCache, digest } from "../_lib/upstream.js";

export const TTL_S = 24 * 60 * 60;
export const MAX_PIC = 600 * 1024;
const FEED_TTL_S = 15 * 60;
const FEED_FAIL_S = 60;
// One story's markup, in characters. A longer story gets no picture, which bounds the work of the scans below.
export const MAX_ITEM = 128 * 1024;
const FEED_KEY = "https://zimpost-cache.invalid/pic-feed/v1/nasa-releases";
const KEY = "https://zimpost-cache.invalid/pic/v1/";
// Exact host names only: no subdomain or suffix match.
export const PIC_HOSTS = new Set(["assets.science.nasa.gov", "www.nasa.gov", "images-assets.nasa.gov"]);

// Another party in a caption or alternative text. Acronyms are case sensitive, words are not.
const PARTY_NAMES = /\b(ESA|CSA|JAXA|ISRO|KARI|CNES|DLR|ASI|NOAA|USGS|USAF|ULA|APL|JHUAPL|SwRI|STScI|MSSS|ASU|CXC|SAO|AFP|AP)\b/;
const PARTY_WORDS = /\b(virgin galactic|virgin orbit|sierra nevada|sierra space|space agency|japan aerospace|associated press|agence france|united launch alliance|roscosmos|spacex|boeing|lockheed|northrop|airbus|maxar|blue origin|axiom|astrobotic|firefly|intuitive machines|rocket lab|caltech|university|institute|getty|reuters|adobe|shutterstock|alamy|flickr|wikimedia|courtesy|copyright|all rights|with permission|creative commons|cc[ -]by|(?:image|photo|photograph|illustration) by)\b|©|\(c\)/i;
// Not a picture for a story: portraits, award pictures, tables and charts.
const NOT_A_PHOTO = /(^|[^a-z])(portraits?|headshots?|awards?|awardees?|honou?rees?|honou?r|ceremony|table|chart|graph|diagram|infographic|logo)([^a-z]|$)/i;
// The only credits accepted: "NASA", or "NASA/" and one of these centres or staff photographers.
const CENTRES = new Set(["GSFC", "JSC", "KSC", "MSFC", "GRC", "LaRC", "ARC", "AFRC", "SSC", "JPL", "Goddard", "Johnson", "Kennedy", "Marshall", "Glenn", "Langley", "Ames", "Armstrong", "Stennis", "Michoud", "Wallops"]);
// NASA's own staff photographers, by full name. A name needs 3 sources (one on nasa.gov) that agree the person is a
// NASA employee; contractors never qualify. None is proven yet (docs/sources-register.md D2).
const STAFF = new Set([]);

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const entities = (s) => String(s).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, code) => {
  if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? all;
  const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : " ";
});
const words = (html) => entities(String(html).replace(/<[^<>]*>/g, " ")).replace(/\s+/g, " ").trim();
const otherParty = (s) => PARTY_NAMES.test(s) || PARTY_WORDS.test(s);

// The credit to show, or null when the picture may not be used.
export function creditOf(raw) {
  const text = words(raw).replace(/^(?:(?:image|photo)\s+)?credits?\s*:\s*/i, "");
  if (text === "NASA") return text;
  const by = text.startsWith("NASA/") ? text.slice(5) : "";
  return CENTRES.has(by) || STAFF.has(by) ? text : null;
}

const attr = (tag, name) => { const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag); return m ? entities(m[1]) : ""; };

// The picture address to fetch: https, an allowed host, a JPEG, about 800 px wide where the host allows it.
function rendition(src) {
  let url;
  try { url = new URL(src); } catch (err) { return ""; }
  if (!plain(url) || !PIC_HOSTS.has(url.hostname) || !/\.jpe?g$/i.test(url.pathname)) return "";
  url.hash = "";
  if (url.hostname === "www.nasa.gov") url.search = "?w=800";
  else if (url.hostname === "assets.science.nasa.gov") url.search = "?w=800&h=800&fit=clip";
  else { url.search = ""; url.pathname = url.pathname.replace(/~(orig|large)(?=\.jpe?g$)/i, "~medium"); }
  return url.href;
}

// The markup without its tables, in one pass. A table that never closes takes the rest with it.
function withoutTables(html) {
  const low = html.replace(/[A-Z]+/g, (s) => s.toLowerCase());
  let out = "";
  let from = 0;
  for (let at = low.indexOf("<table"); at >= 0; at = low.indexOf("<table", at + 6)) {
    if (at < from || /\w/.test(low.charAt(at + 6))) continue;
    out += `${html.slice(from, at)} `;
    const close = low.indexOf("</table>", at);
    if (close < 0) return out;
    from = close + 8;
  }
  return out + html.slice(from);
}

// Every pattern here stops at the next tag, so broken markup costs one pass, not one per tag.
// The first qualifying picture of one story's markup: a landscape JPEG whose own caption block holds a NASA
// credit. { src, credit } or null.
export function firstPicture(html) {
  const content = withoutTables(String(html));
  const figure = /<figure\b[^<>]*>((?:(?!<figure\b)[\s\S])*?)<\/figure>/gi;
  // Sticky: the caption must follow its own figure at once, so a credit is never borrowed from another picture.
  const caption = /\s*<figcaption\b([^<>]*)>([\s\S]*?)<\/figcaption>/iy;
  for (let m = figure.exec(content); m; m = figure.exec(content)) {
    caption.lastIndex = figure.lastIndex;
    const cap = caption.exec(content);
    const img = /<img\b[^<>]*>/i.exec(m[1]);
    if (!cap || !/\bhds-caption\b/.test(attr(cap[1], "class")) || !img) continue;
    const credits = [...cap[2].matchAll(/<div class="hds-credits">((?:(?!<div\b)[\s\S])*?)<\/div>/g)];
    const credit = credits.length === 1 ? creditOf(credits[0][1]) : null;
    const width = Number(attr(img[0], "width"));
    const height = Number(attr(img[0], "height"));
    if (!credit || !(width >= 400) || !(height > 0) || width < height) continue;
    const src = rendition(attr(img[0], "src"));
    if (!src) continue;
    const said = `${words(cap[2].replace(credits[0][0], " "))} ${attr(img[0], "alt")}`;
    if (otherParty(said) || NOT_A_PHOTO.test(said) || NOT_A_PHOTO.test(new URL(src).pathname)) continue;
    return { src, credit };
  }
  return null;
}

const hrefOf = (raw) => { try { return new URL(String(raw).trim()).href; } catch (err) { return ""; } };
const between = (s, open, close) => { const a = s.indexOf(open); const b = a < 0 ? -1 : s.indexOf(close, a + open.length); return b < 0 ? "" : s.slice(a + open.length, b); };

// The picture of the story with this link in the feed, or null. APOD and award stories are never used.
export function pick(xml, link) {
  for (const part of String(xml).split("<item>").slice(1)) {
    const item = part.split("</item>")[0];
    if (hrefOf(entities(between(item, "<link>", "</link>"))) !== link) continue;
    const head = `${between(item, "<title>", "</title>")} ${link} ${[...item.matchAll(/<category>(?:<!\[CDATA\[)?([^<\]]*)/g)].map((c) => c[1]).join(" ")}`;
    if (/(^|[^a-z])(apod|awards?|awardees?|honou?rs?|portraits?)([^a-z]|$)/i.test(head)) return null;
    if (item.length > MAX_ITEM) return null;
    return firstPicture(between(item, "<content:encoded><![CDATA[", "]]></content:encoded>"));
  }
  return null;
}

// A story link the phone may name: https on nasa.gov. It is only compared with the feed, never fetched.
function storyLink(raw) {
  if (typeof raw !== "string" || raw.length > 500) return "";
  const href = hrefOf(raw);
  if (!href) return "";
  const url = new URL(href);
  return plain(url) && (url.hostname === "nasa.gov" || url.hostname.endsWith(".nasa.gov")) ? href : "";
}

async function feed() {
  const cache = edgeCache();
  const hit = await cache.get(FEED_KEY, FEED_TTL_S * 1000);
  if (hit && typeof hit.xml === "string") return hit.xml;
  // A failed fetch is remembered for a minute, so a feed that is down is not asked once per picture.
  if (hit && hit.failed && Date.now() - hit.fetchedAt < FEED_FAIL_S * 1000) return null;
  const got = await fetchText(FEEDS["nasa-releases"], (u) => FEED_HOSTS.has(u.hostname), { accept: "application/rss+xml, application/xml, text/xml" });
  if (got.error || got.status !== 200 || !/<rss[\s>]/.test(got.text.slice(0, 4096))) {
    await cache.put(FEED_KEY, { fetchedAt: Date.now(), failed: true }, FEED_FAIL_S);
    return null;
  }
  await cache.put(FEED_KEY, { fetchedAt: Date.now(), xml: got.text }, FEED_TTL_S);
  return got.text;
}

const isJpeg = (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

// { type, bytes } of an acceptable picture, or null. Refusals are kept; a passing fault is not.
async function picture(src) {
  const cache = bytesCache();
  const key = KEY + (await digest(src));
  const hit = await cache.get(key, TTL_S * 1000);
  if (hit) return hit.refused ? null : hit;
  const got = await fetchBytes(src, (u) => PIC_HOSTS.has(u.hostname), { accept: "image/jpeg", max: MAX_PIC });
  if (got.error === "fetch_failed" || got.status === 429 || got.status >= 500) return null;
  const ok = !got.error && got.status === 200 && got.type === "image/jpeg" && isJpeg(got.bytes);
  const value = ok ? { type: "image/jpeg", bytes: got.bytes } : null;
  await cache.put(key, value, TTL_S);
  return value;
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const link = storyLink(gate.body.link);
  if (!link) return json({ error: "bad_request" }, 400);
  const xml = await feed();
  if (xml === null) return json({ error: "fetch_failed" }, 502);
  const chosen = pick(xml, link);
  const got = chosen ? await picture(chosen.src) : null;
  if (!got) return json({ picture: null });
  return new Response(got.bytes, {
    status: 200,
    headers: {
      "content-type": got.type, "cache-control": "no-store", "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'", "x-pic-credit": encodeURIComponent(chosen.credit),
    },
  });
}
