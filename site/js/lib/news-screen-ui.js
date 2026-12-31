// Markup for the News screen (ZP-N1). Every outside string goes through esc(); links are https only
// (news-feed.js already checked them against the outlet's domains). No inline style, no innerHTML from outside text.
import { esc } from "./dom.js";
import { t } from "./i18n.js";
import { byId } from "./news-sources.js";
import { label } from "./news-group.js";
import { typeOf } from "./news-sections.js";
import { ago } from "./news-feed.js";
import { safePicture } from "./daily.js";
import { drawnSvg, drawnKind } from "./news-pics.js";

const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

// Our own drawn picture, in the same box as a photo or a map, with a caption that says what it is.
const drawn = (feedId) => `<div class="nws-slot" data-state="drawn">${drawnSvg(drawnKind(feedId))}</div>`;
const drawnCap = (noPlace) => `<p class="nws-cap"><span class="nws-cap-l"><span class="nws-cap-e">${esc(t("news.pic.drawnCap"))}</span></span>${noPlace ? `<span class="nws-cap-l"><span class="nws-cap-e">${esc(t("news.pic.none"))}</span></span>` : ""}</p>`;

// lead: the first story of the Top list is drawn larger (look D, 22 px); the others keep the body size.
// slot (ZP-NEWS-IMG): undefined draws no picture area (text-only); "none" (names no place) and "plain" (the place
// index did not load) draw our own picture; an object { key, owner } draws a picture slot of its final size with its
// two-line caption below it, which news-pics.js fills. The lead's picture sits above its text, full width; the
// others sit right of it, and the caption runs under the whole row.
export function rowHtml(g, now = Date.now(), hasMap = false, lead = false, slot = undefined) {
  const s = g.lead;
  const f = byId(s.feed);
  const lb = label(g);
  const type = typeOf(s);
  const count = lb.kind === "reported" ? t("news.reportedBy", { n: lb.n }) : t("news.singleSource");
  const own = typeof slot === "string";
  const box = own ? drawn(s.feed) : slot ? `<div class="nws-slot" data-state="wait" data-owner="${slot.owner ? "1" : "0"}"></div>` : "";
  const cap = own ? drawnCap(slot === "none") : box ? `<p class="nws-cap"></p>` : "";
  return `<li class="nws-story${lead ? " nws-lead" : ""}" data-link="${esc(s.link)}">
    ${lead ? box + cap : ""}<div class="nws-row"><div class="nws-txt">
    <p class="nws-meta"><button class="nws-outlet" type="button" data-feed="${esc(s.feed)}" aria-label="${esc(t("news.about", { outlet: f.outlet }))}">${esc(f.outlet)}</button>${s.time ? `<span>${esc(ago(s.time, now))}</span>` : ""}<span>${esc(count)}</span>${type ? `<span class="nws-type">${esc(type)}</span>` : ""}</p>
    <h3 class="nws-title">${link(s.link, s.title)}</h3>
    ${s.summary ? `<p class="nws-sum" title="${esc(s.summary)}">${esc(s.summary)}</p>` : ""}
    <p class="nws-acts"><button class="btn-quiet nws-detail-btn" type="button" data-detail="${esc(s.link)}">${esc(t("news.details"))}</button>${hasMap ? `<button class="btn-quiet nws-map-btn" type="button" data-map="${esc(s.link)}" aria-expanded="false">${esc(t("news.map"))}</button>` : ""}</p>
    </div>${lead ? "" : box}</div>${lead ? "" : cap}
    <div class="nws-map" hidden></div>
  </li>`;
}

// slotOf(g) gives each story's slot (see rowHtml). A section with a heading folds: a folded one keeps its heading and
// draws no story, so it asks for no picture and no map.
export function sectionHtml(sections, now, hasMap = () => false, lead = false, slotOf = () => undefined, folded = new Set()) {
  let first = lead;
  return sections.map((sec) => {
    const shut = !!sec.heading && folded.has(sec.id);
    const head = sec.heading ? `<h2 class="nws-h"><button type="button" class="sec-fold" data-fold="${esc(sec.id)}" aria-expanded="${!shut}">${esc(sec.heading)}</button></h2>` : "";
    const rows = shut ? "" : `<ol class="nws-list">${sec.groups.map((g) => { const on = first; first = false; return rowHtml(g, now, hasMap(g), on, slotOf(g)); }).join("")}</ol>`;
    return `<section class="nws-sec">${head}<div${shut ? " hidden" : ""}>${rows}</div></section>`;
  }).join("");
}

// The right-hand column on a wide screen: what each outlet says about the story, in its own words.
export function detailHtml(g, now = Date.now()) {
  const items = [...g.items].sort((a, b) => b.time - a.time);
  return `<h2 class="nws-h">${esc(t("news.keyPoints"))}</h2><p class="nws-fine">${esc(t("news.keyPointsFine"))}</p>
    <ul class="nws-key">${items.map((s) => `<li><strong>${esc(byId(s.feed).outlet)}</strong>${s.time ? ` <span>${esc(ago(s.time, now))}</span>` : ""}<br>${link(s.link, s.title)}${s.summary ? `<br><span class="nws-sum">${esc(s.summary)}</span>` : ""}</li>`).join("")}</ul>`;
}

export function placePicHtml(raw, name) {
  const p = safePicture(raw);
  if (!p) return "";
  const credit = [p.artist, p.licence].filter(Boolean).join(", ");
  return `<figure class="nws-pic"><img src="${esc(p.image)}" alt="${esc(t("news.photoAlt", { name }))}"><figcaption>${esc(t("news.photoCaption", { name }))} ${esc(credit)}${p.page ? ` . ${link(p.page, t("news.commons"))}` : ""}</figcaption></figure>`;
}

// A saved story keeps no summary or place, so its picture is always our own drawing.
export function savedHtml(list, pictures = true) {
  if (!list.length) return `<p class="nws-note">${esc(t("news.savedEmpty"))}</p>`;
  return `<ol class="nws-list">${list.map((r) => `<li class="nws-story"><div class="nws-row"><div class="nws-txt"><p class="nws-meta">${esc(r.outlet || "")}</p><h3 class="nws-title">${link(r.url, r.title)}</h3>${r.note ? `<p class="nws-sum">${esc(t("news.yourNote", { note: r.note }))}</p>` : ""}</div>${pictures ? drawn("") : ""}</div>${pictures ? drawnCap(false) : ""}</li>`).join("")}</ol>`;
}
