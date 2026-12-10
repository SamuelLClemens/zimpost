// The source label sheet (docs/news-design.md 1.3): who owns the outlet and where that fact came
// from, which host the feed comes from, when this copy was fetched, and the corrections page.
// A fact with no source link says "unverified". Built with text only; links are https.
import { esc } from "./dom.js";
import { CHECKED } from "./news-sources.js";
import { t, d, region } from "./i18n.js";

function country(code) {
  return code === "INT" ? t("news.label.international") : region(code);
}

export const clock = (time) => (time ? d(new Date(time), { hour: "2-digit", minute: "2-digit" }) : "");

const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

export function labelHtml(feed, fetchedAt) {
  const host = new URL(feed.url).hostname;
  const source = feed.ownershipSource
    ? `${link(feed.ownershipSource, t("news.label.whereFrom"))}, ${esc(t("news.label.checked", { date: CHECKED }))}`
    : esc(t("news.label.unverified"));
  const fetched = fetchedAt ? esc(t("news.label.fetched", { time: clock(fetchedAt) })) : esc(t("news.label.notFetched"));
  const fixes = feed.correctionsUrl ? link(feed.correctionsUrl, t("news.label.correctionsPage")) : esc(t("news.label.noCorrections"));
  return `<h3 class="nw-sheet-title">${esc(feed.outlet)}</h3>
    <dl class="nw-facts">
      <dt>${esc(t("news.label.country"))}</dt><dd>${esc(country(feed.country))}</dd>
      <dt>${esc(t("news.label.owner"))}</dt><dd>${esc(feed.ownership)}<br><span class="nw-fact-src">${source}</span></dd>
      <dt>${esc(t("news.label.feed"))}</dt><dd>${esc(host)} (${esc(feed.topic)})<br><span class="nw-fact-src">${fetched}</span></dd>
      <dt>${esc(t("news.label.corrections"))}</dt><dd>${fixes}</dd>
    </dl>
    <p class="nw-fine">${esc(t("news.label.fine"))}</p>
    <button class="btn-quiet nw-sheet-close" type="button">${esc(t("news.close"))}</button>`;
}

// Opens the sheet as a modal dialog inside `host` (the top layer, so the card never clips it).
export function openLabel(host, feed, fetchedAt) {
  const dlg = document.createElement("dialog");
  dlg.className = "nw-sheet";
  dlg.setAttribute("aria-label", t("news.about", { outlet: feed.outlet }));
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
