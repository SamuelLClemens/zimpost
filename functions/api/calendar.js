// POST /api/calendar: "Show only" calendars. The phone sends the secret calendar link in the POST
// body (never in a URL); this function fetches it, reads the events for the asked days and returns
// only title, place, start, end and all-day. Nothing is stored, cached or logged here.
import { guard, json } from "../_lib/guard.js";
import { eventsBetween } from "../_lib/ics.js";

const HOSTS = new Set(["calendar.google.com", "outlook.office365.com", "outlook.live.com"]);
// A calendar id from the owner's list (site/js/lib/cal-list.js): old fixed ids or random "c-" ids.
const SOURCE_RE = /^[a-z0-9-]{1,40}$/;
const MAX_SPAN_DAYS = 62;
const MAX_TEXT = 2 * 1024 * 1024;
const TIMEOUT_MS = 10000;
const MAX_HOPS = 2;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function allowed(url) {
  return url.protocol === "https:" && HOSTS.has(url.hostname) && !url.username && !url.password && !url.port;
}

async function readCapped(response) {
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_TEXT) { reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  return new TextDecoder().decode(all);
}

async function fetchIcs(link) {
  let url;
  try { url = new URL(link); } catch (err) { return { error: "bad_link" }; }
  if (!allowed(url)) return { error: "not_allowed" };
  const timer = new AbortController();
  const stop = setTimeout(() => timer.abort(), TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      const res = await fetch(url.toString(), {
        redirect: "manual", signal: timer.signal, headers: { accept: "text/calendar, text/plain" }, cf: { cacheTtl: -1 },
      });
      if (res.status >= 300 && res.status < 400) {
        const where = res.headers.get("location");
        if (!where || hop === MAX_HOPS) return { error: "fetch_failed" };
        try { url = new URL(where, url); } catch (err) { return { error: "fetch_failed" }; }
        if (!allowed(url)) return { error: "not_allowed" };
        continue;
      }
      if (!res.ok || !res.body) return { error: "fetch_failed" };
      const text = await readCapped(res);
      return text === null ? { error: "too_big" } : { text };
    }
    return { error: "fetch_failed" };
  } catch (err) {
    return { error: "fetch_failed" };
  } finally {
    clearTimeout(stop);
  }
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const { source, mode, link, from, to } = gate.body;
  if (typeof source !== "string" || !SOURCE_RE.test(source) || mode !== "show" || typeof link !== "string" || link.length > 2048) return json({ error: "bad_request" }, 400);
  if (!DAY_RE.test(from || "") || !DAY_RE.test(to || "")) return json({ error: "bad_request" }, 400);
  const span = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000;
  if (!(span >= 0 && span <= MAX_SPAN_DAYS)) return json({ error: "bad_request" }, 400);
  const got = await fetchIcs(link);
  if (got.error) return json({ error: got.error }, got.error === "fetch_failed" ? 502 : 400);
  if (!/BEGIN:VCALENDAR/.test(got.text)) return json({ error: "parse_failed" }, 502);
  try {
    const events = eventsBetween(got.text, from, to).map((e) => ({ ...e, source }));
    return json({ source, from, to, events });
  } catch (err) {
    return json({ error: "parse_failed" }, 502);
  }
}
