// POST /api/archive: "is there an Internet Archive copy of this story?" (slice 9d, docs/news-design.md 6a.3).
// Body { url }: the story's address, https, on a catalogue outlet's domain. It travels in this POST body only.
// The Function asks the Wayback availability API; the Internet Archive sees the address coming from
// Cloudflare, never from the phone. The answer is { found: true, url, at } with an archive.org address, or
// { found: false }. Nothing is cached and nothing is logged. This Function never asks the Archive to save a page.
import { guard, json } from "../_lib/guard.js";
import { CATALOGUE_DOMAINS } from "../_lib/feeds.js";
import { fetchText } from "../_lib/upstream.js";

const HOST = "archive.org";
const onCatalogue = (host) => CATALOGUE_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
const onArchive = (host) => host === HOST || host.endsWith(`.${HOST}`);

// The story address, or null when it is not an https address on a catalogue outlet's domain.
export function cleanUrl(value) {
  if (typeof value !== "string" || value.length > 500) return null;
  let u;
  try { u = new URL(value); } catch (err) { return null; }
  if (u.protocol !== "https:" || u.username || u.password || !onCatalogue(u.hostname.toLowerCase())) return null;
  return u.href;
}

// Reads the Wayback answer into { found, url, at } or { found: false }.
export function cleanAnswer(data) {
  const c = data && data.archived_snapshots && data.archived_snapshots.closest;
  if (!c || c.available === false || typeof c.url !== "string") return { found: false };
  let u;
  try { u = new URL(c.url.replace(/^http:/, "https:")); } catch (err) { return { found: false }; }
  if (u.protocol !== "https:" || !onArchive(u.hostname.toLowerCase())) return { found: false };
  const ts = String(c.timestamp || "");
  const at = /^\d{14}$/.test(ts) ? `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}T${ts.slice(8, 10)}:${ts.slice(10, 12)}:${ts.slice(12, 14)}Z` : null;
  return { found: true, url: u.href, at };
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const url = cleanUrl(gate.body.url);
  if (!url) return json({ error: "bad_request" }, 400);
  const got = await fetchText(`https://${HOST}/wayback/available?url=${encodeURIComponent(url)}`, (u) => u.hostname === HOST, { accept: "application/json", max: 64 * 1024 });
  if (got.error) return json({ error: "fetch_failed" }, 502);
  if (got.status === 429) return json({ error: "busy" }, 429);
  if (got.status !== 200) return json({ error: "fetch_failed" }, 502);
  let data = null;
  try { data = JSON.parse(got.text); } catch (err) { data = null; }
  if (!data) return json({ error: "fetch_failed" }, 502);
  return json(cleanAnswer(data));
}
