// The source label sheet (docs/news-design.md 1.3): who owns the outlet and where that fact came
// from, which host the feed comes from, when this copy was fetched, and the corrections page.
// A fact with no source link says "unverified". Built with text only; links are https.
import { esc } from "./dom.js";
import { CHECKED } from "./news-sources.js";

function country(code) {
  if (code === "INT") return "International";
  try { return new Intl.DisplayNames(undefined, { type: "region" }).of(code) || code; } catch (err) { return code; }
}

export const clock = (time) => (time ? new Date(time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "");

const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

export function labelHtml(feed, fetchedAt) {
  const host = new URL(feed.url).hostname;
  const source = feed.ownershipSource
    ? `${link(feed.ownershipSource, "Where this comes from")}, checked ${esc(CHECKED)}`
    : "Unverified: no source link yet";
  const fetched = fetchedAt ? `Feed fetched ${esc(clock(fetchedAt))}` : "Feed not fetched yet";
  const fixes = feed.correctionsUrl ? link(feed.correctionsUrl, "Corrections page") : "No corrections page listed";
  return `<h3 class="nw-sheet-title">${esc(feed.outlet)}</h3>
    <dl class="nw-facts">
      <dt>Country</dt><dd>${esc(country(feed.country))}</dd>
      <dt>Owner</dt><dd>${esc(feed.ownership)}<br><span class="nw-fact-src">${source}</span></dd>
      <dt>Feed</dt><dd>${esc(host)} (${esc(feed.topic)})<br><span class="nw-fact-src">${fetched}</span></dd>
      <dt>Corrections</dt><dd>${fixes}</dd>
    </dl>
    <p class="nw-fine">Zimpost shows the outlet's headline as written and links to its own page.</p>
    <button class="btn-quiet nw-sheet-close" type="button">Close</button>`;
}

// Opens the sheet as a modal dialog inside `host` (the top layer, so the card never clips it).
export function openLabel(host, feed, fetchedAt) {
  const dlg = document.createElement("dialog");
  dlg.className = "nw-sheet";
  dlg.setAttribute("aria-label", `About ${feed.outlet}`);
  dlg.innerHTML = labelHtml(feed, fetchedAt);
  const done = () => { dlg.close(); dlg.remove(); };
  dlg.querySelector(".nw-sheet-close").addEventListener("click", done);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) done(); });
  dlg.addEventListener("cancel", () => dlg.remove());
  host.appendChild(dlg);
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  const first = dlg.querySelector("a, button");
  if (first) first.focus();
}
