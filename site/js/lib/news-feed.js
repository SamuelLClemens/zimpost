// Reads one feed (RSS 2.0, RDF/RSS 1.0 or Atom) into plain stories. Text only: every value comes out
// of textContent, nothing from a feed is ever inserted as HTML, and publisher images are ignored here
// (docs/news-design.md 1.4, T4). The one exception, NASA's own photos, is picked by our server (functions/api/pic.js). A link must be https and on the outlet's own domain, else the story
// is dropped and counted. The summary is the outlet's description with its markup removed and
// trimmed to about 200 characters at a word boundary.
import { t, d } from "./i18n.js";

const SUMMARY_CHARS = 200;

const clean = (text) => String(text || "").replace(/\s+/g, " ").trim();

// Direct child elements by local name, so namespaces (dc:date, content:encoded) read the same way.
function kids(parent, names) {
  const out = [];
  for (const c of parent.children) if (names.includes(c.localName)) out.push(c);
  return out;
}
const firstText = (parent, names) => { const k = kids(parent, names)[0]; return k ? k.textContent : ""; };

// Strips markup from an escaped-HTML description. The document is inert: nothing in it loads or runs.
function plainText(raw) {
  const text = String(raw || "");
  if (!/[<&]/.test(text)) return clean(text);
  const doc = new DOMParser().parseFromString(text, "text/html");
  return clean(doc.body ? doc.body.textContent : "");
}

export function trim(text, max = SUMMARY_CHARS) {
  const t = clean(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut.slice(0, max)).replace(/[\s.,;:!?-]+$/, "")}…`;
}

// A story link: https, on one of the outlet's domains, no credentials. Returns the href or "".
function safeLink(raw, domains) {
  let url;
  try { url = new URL(clean(raw)); } catch (err) { return ""; }
  if (url.protocol !== "https:" || url.username || url.password) return "";
  const host = url.hostname.toLowerCase();
  return domains.some((d) => host === d || host.endsWith(`.${d}`)) ? url.href : "";
}

function linkOf(item) {
  // RSS and RDF: <link>text</link>. Atom: <link rel="alternate" href="..."/>.
  const links = kids(item, ["link"]);
  for (const l of links) {
    const rel = l.getAttribute("rel");
    if ((l.getAttribute("href")) && (!rel || rel === "alternate")) return l.getAttribute("href");
  }
  for (const l of links) if (l.textContent.trim()) return l.textContent;
  const guid = kids(item, ["guid"])[0];
  if (guid && guid.getAttribute("isPermaLink") !== "false") return guid.textContent;
  return "";
}

// feed: a catalogue record ({ id, domains, ... }). Returns { items, dropped, error }.
// Each item is { feed, title, summary, link, time } with time in ms (0 when the feed gave none).
export function parse(xml, feed) {
  let doc;
  try { doc = new DOMParser().parseFromString(String(xml || ""), "text/xml"); } catch (err) { return { items: [], dropped: 0, error: "parse" }; }
  if (!doc || !doc.documentElement || doc.getElementsByTagName("parsererror").length) return { items: [], dropped: 0, error: "parse" };
  const nodes = [...doc.getElementsByTagNameNS("*", "item"), ...doc.getElementsByTagNameNS("*", "entry")];
  const items = [];
  let dropped = 0;
  for (const n of nodes) {
    const title = clean(firstText(n, ["title"]));
    const link = safeLink(linkOf(n), feed.domains);
    if (!title || !link) { dropped++; continue; }
    const body = firstText(n, ["description", "summary"]) || firstText(n, ["encoded", "content"]);
    const when = Date.parse(clean(firstText(n, ["pubDate", "date", "published", "updated"])));
    items.push({ feed: feed.id, title: title.slice(0, 300), summary: feed.headlinesOnly ? "" : trim(plainText(body)), link, time: Number.isFinite(when) ? when : 0 });
  }
  return { items, dropped, error: "" };
}

// The newest `per` stories of each feed, then everything newest first. A display cap, not ranking.
export function merge(lists, per = 5, total = 30) {
  const picked = [];
  const seen = new Set();
  for (const list of lists) {
    let n = 0;
    for (const s of [...list].sort((a, b) => b.time - a.time)) {
      if (n >= per) break;
      if (seen.has(s.link)) continue;
      seen.add(s.link);
      picked.push(s);
      n++;
    }
  }
  return picked.sort((a, b) => b.time - a.time).slice(0, total);
}

// "35 min", "2 h", "Yesterday" or "3 Dec" (the phone's language), "" when unknown.
export function ago(time, now = Date.now()) {
  if (!time) return "";
  const min = Math.round((now - time) / 60000);
  if (min < 1) return t("news.ago.now");
  if (min < 60) return t("news.ago.min", { n: min });
  if (min < 24 * 60) return t("news.ago.hour", { n: Math.round(min / 60) });
  if (min < 48 * 60) return t("news.ago.yesterday");
  return d(new Date(time), { day: "numeric", month: "short" });
}
