// POST /api/news: the catalogue feeds for the news card (slice 9, docs/news-design.md 7.2).
// Body { feeds: [ids] }, 1 to 12 ids, each one in functions/_lib/feeds.js; anything else is 400. A retired
// id answers status "retired" with no text, and is never fetched or read from the cache.
// Answers { feeds: [{ id, fetchedAt, status, xml }] }. Each feed is kept at the edge for 15 minutes
// under a key made from the feed id only. The phone parses the XML; this function sends it as it
// came and reads nothing from it. The body holds no personal value. Nothing is logged.
import { guard, json } from "../_lib/guard.js";
import { FEEDS, FEED_HOSTS, RETIRED } from "../_lib/feeds.js";
import { fetchText, edgeCache } from "../_lib/upstream.js";

export const TTL_S = 15 * 60;
export const MAX_IDS = 12;
const KEY = "https://zimpost-cache.invalid/news/v1/";
const ACCEPT = "application/rss+xml, application/atom+xml, application/xml, text/xml";
const own = (id) => Object.prototype.hasOwnProperty.call(FEEDS, id);

async function one(id, cache) {
  if (RETIRED.includes(id)) return { id, fetchedAt: Date.now(), status: "retired", xml: "" };
  const hit = await cache.get(KEY + id, TTL_S * 1000);
  if (hit && typeof hit.xml === "string") return { id, fetchedAt: hit.fetchedAt, status: "ok", xml: hit.xml };
  const got = await fetchText(FEEDS[id], (u) => FEED_HOSTS.has(u.hostname), { accept: ACCEPT });
  if (got.error) return { id, fetchedAt: Date.now(), status: got.error, xml: "" };
  if (got.status < 200 || got.status >= 300 || !/<(rss|feed|rdf:RDF)[\s>]/.test(got.text.slice(0, 4096))) {
    return { id, fetchedAt: Date.now(), status: "fetch_failed", xml: "" };
  }
  const fetchedAt = Date.now();
  await cache.put(KEY + id, { fetchedAt, xml: got.text }, TTL_S);
  return { id, fetchedAt, status: "ok", xml: got.text };
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const ids = gate.body.feeds;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > MAX_IDS) return json({ error: "bad_request" }, 400);
  if (!ids.every((id) => typeof id === "string" && (own(id) || RETIRED.includes(id)))) return json({ error: "bad_request" }, 400);
  const cache = edgeCache();
  // `age` is by the server's clock, so the phone's clock does not matter.
  const feeds = (await Promise.all([...new Set(ids)].map((id) => one(id, cache)))).map((f) => ({ ...f, age: Date.now() - f.fetchedAt }));
  return json({ feeds });
}
