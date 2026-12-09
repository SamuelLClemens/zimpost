// Markup for the News screen (ZP-N1). Every outside string goes through esc(); links are https only
// (news-feed.js already checked them against the outlet's domains). No inline style, no innerHTML from outside text.
import { esc } from "./dom.js";
import { byId } from "./news-sources.js";
import { label } from "./news-group.js";
import { typeOf } from "./news-sections.js";
import { ago } from "./news-feed.js";
import { safePicture } from "./daily.js";

const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

export function rowHtml(g, now = Date.now(), hasMap = false) {
  const s = g.lead;
  const f = byId(s.feed);
  const lb = label(g);
  const type = typeOf(s);
  const count = lb.kind === "reported" ? `Reported by ${lb.n}` : "Single source so far";
  return `<li class="nws-story" data-link="${esc(s.link)}">
    <p class="nws-meta"><button class="nws-outlet" type="button" data-feed="${esc(s.feed)}" aria-label="About ${esc(f.outlet)}">${esc(f.outlet)}</button>${s.time ? `<span>${esc(ago(s.time, now))}</span>` : ""}<span>${esc(count)}</span>${type ? `<span class="nws-type">${esc(type)}</span>` : ""}</p>
    <h3 class="nws-title">${link(s.link, s.title)}</h3>
    ${s.summary ? `<p class="nws-sum">${esc(s.summary)}</p>` : ""}
    <p class="nws-acts"><button class="btn-quiet nws-detail-btn" type="button" data-detail="${esc(s.link)}">Details</button>${hasMap ? `<button class="btn-quiet nws-map-btn" type="button" data-map="${esc(s.link)}" aria-expanded="false">Map</button>` : ""}</p>
    <div class="nws-map" hidden></div>
  </li>`;
}

export function sectionHtml(sections, now, hasMap = () => false) {
  return sections.map((sec) => `<section class="nws-sec">${sec.heading ? `<h2 class="nws-h">${esc(sec.heading)}</h2>` : ""}<ol class="nws-list">${sec.groups.map((g) => rowHtml(g, now, hasMap(g))).join("")}</ol></section>`).join("");
}

// The right-hand column on a wide screen: what each outlet says about the story, in its own words.
export function detailHtml(g, now = Date.now()) {
  const items = [...g.items].sort((a, b) => b.time - a.time);
  return `<h2 class="nws-h">Key points</h2><p class="nws-fine">The outlets' own summaries, newest first. Zimpost has not checked the facts.</p>
    <ul class="nws-key">${items.map((s) => `<li><strong>${esc(byId(s.feed).outlet)}</strong>${s.time ? ` <span>${esc(ago(s.time, now))}</span>` : ""}<br>${link(s.link, s.title)}${s.summary ? `<br><span class="nws-sum">${esc(s.summary)}</span>` : ""}</li>`).join("")}</ul>`;
}

export function placePicHtml(raw, name) {
  const p = safePicture(raw);
  if (!p) return "";
  const credit = [p.artist, p.licence].filter(Boolean).join(", ");
  return `<figure class="nws-pic"><img src="${esc(p.image)}" alt="${esc(`A photo of ${name}`)}"><figcaption>Photo of ${esc(name)}, not of a news event. ${esc(credit)}${p.page ? ` . ${link(p.page, "Wikimedia Commons")}` : ""}</figcaption></figure>`;
}

export function savedHtml(list) {
  if (!list.length) return '<p class="nws-note">Nothing saved yet. Use Save on a story in the News card.</p>';
  return `<ol class="nws-list">${list.map((r) => `<li class="nws-story"><p class="nws-meta">${esc(r.outlet || "")}</p><h3 class="nws-title">${link(r.url, r.title)}</h3>${r.note ? `<p class="nws-sum">Your note: ${esc(r.note)}</p>` : ""}</li>`).join("")}</ol>`;
}
