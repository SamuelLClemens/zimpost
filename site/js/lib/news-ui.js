// The parts of the news card that show grouping and ranking (slice 9b): the story row with its label and
// the More, Less and Why buttons, the "Why am I seeing this?" sheet and the Manage sheet.
// Text comes from the outlet or from this file and always goes through esc().
import { esc } from "./dom.js";
import { byId, OUTLETS } from "./news-sources.js";
import { label, isAnalysis } from "./news-group.js";
import { why, rows } from "./news-rank.js";

const nameOf = (s) => { const f = byId(s.feed); return f ? f.outlet : s.feed; };

export function groupHtml(g, agoText, updated, pressed) {
  const saved = pressed && pressed.saved;
  const s = g.lead;
  const f = byId(s.feed);
  const lb = label(g);
  const up = updated && updated[s.link];
  const chip = lb.kind === "reported"
    ? `<button class="nw-chip" type="button" data-tip="reported" data-link="${esc(s.link)}">Reported by ${lb.n}: ${esc(lb.outlets.join(", "))}</button>`
    : '<button class="nw-chip nw-chip-single" type="button" data-tip="single" data-link="' + esc(s.link) + '">Single source so far</button>';
  const extra = (isAnalysis(s) ? `<button class="nw-chip nw-chip-note" type="button" data-tip="analysis" data-link="${esc(s.link)}">Analysis</button>` : "")
    + (up ? `<button class="nw-chip nw-chip-note" type="button" data-tip="updated" data-link="${esc(s.link)}">Updated</button>` : "");
  const p = pressed || {};
  return `<li class="nw-story" data-link="${esc(s.link)}">
    <p class="nw-meta"><button class="nw-outlet" type="button" data-feed="${esc(s.feed)}" aria-label="About ${esc(f.outlet)}">${esc(f.outlet)}</button>${s.time ? `<span class="nw-time">${esc(agoText(s.time))}</span>` : ""}</p>
    <h3 class="nw-title"><a href="${esc(s.link)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></h3>
    ${s.summary ? `<p class="nw-sum">${esc(s.summary)}</p>` : ""}
    <p class="nw-labels">${chip}${extra}</p>
    <p class="nw-acts">
      <button class="btn-quiet nw-act" type="button" data-act="more" data-link="${esc(s.link)}" aria-pressed="${p.more === true}">More</button>
      <button class="btn-quiet nw-act" type="button" data-act="less" data-link="${esc(s.link)}" aria-pressed="${p.less === true}">Less</button>
      <button class="btn-quiet nw-act" type="button" data-act="why" data-link="${esc(s.link)}">Why?</button>
      <button class="btn-quiet nw-act" type="button" data-act="save" data-link="${esc(s.link)}" aria-pressed="${saved === true}">${saved ? "Saved" : "Save"}</button>
    </p>
  </li>`;
}

// What each label means, in plain words (docs/news-design.md 2.3 and 2.4).
export function tipHtml(kind, g, updated) {
  const s = g.lead;
  if (kind === "reported") {
    const lb = label(g);
    return `<h3 class="nw-sheet-title">Reported by ${lb.n}</h3>
      <p>${lb.n} outlets in your list report this story: ${esc(lb.outlets.join(", "))}.</p>
      <ul class="nw-why">${g.items.map((x) => `<li>${esc(nameOf(x))}: <a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a></li>`).join("")}</ul>
      <p class="nw-fine">Outlets often copy the same wire report, so several outlets can still trace back to one report. Zimpost has not checked the facts.</p>`;
  }
  if (kind === "single") return '<h3 class="nw-sheet-title">Single source so far</h3><p>Only one outlet in your list reports this so far. Others may follow.</p><p class="nw-fine">Zimpost has not checked the facts.</p>';
  if (kind === "analysis") return '<h3 class="nw-sheet-title">Analysis</h3><p>This is analysis, not straight news.</p>';
  const u = updated && updated[s.link];
  return `<h3 class="nw-sheet-title">Updated</h3><p>The outlet changed this headline.</p>${u ? `<dl class="nw-facts"><dt>Before</dt><dd>${esc(u.old)}</dd><dt>Now</dt><dd>${esc(s.title)}</dd></dl>` : ""}`;
}

export function whyHtml(g, prefs, ctx) {
  const s = g.lead;
  return `<h3 class="nw-sheet-title">Why this story</h3>
    <ul class="nw-why">${[...(prefs.learned ? [] : ["The list is newest first"]), ...why(g, prefs, ctx)].map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    <p class="nw-fine">Worked out on this phone. What you read never leaves it.</p>
    <div class="nw-sheet-row">
      <button class="btn-quiet" type="button" data-act="less-sheet" data-link="${esc(s.link)}">Less like this</button>
      <button class="btn-quiet" type="button" data-act="hide" data-outlet="${esc(byId(s.feed).key)}">Hide ${esc(byId(s.feed).outlet)}</button>
      <button class="btn-quiet" type="button" data-act="manage">Manage</button>
    </div>`;
}

export function manageHtml(prefs) {
  const list = rows(prefs);
  const hidden = prefs.hidden;
  return `<h3 class="nw-sheet-title">What Zimpost has learned</h3>
    <p class="nw-fine">The News card shows the newest stories first. Switch this on to order it by what you liked.</p>
    <div class="nw-sheet-row"><button class="btn-quiet nw-act" type="button" data-act="learned" aria-pressed="${prefs.learned === true}">Order by what I liked: ${prefs.learned ? "on" : "off"}</button></div>
    ${list.length ? `<ul class="nw-learn">${list.map((r) => `<li><span>${esc(r.kind)}: <strong>${esc(r.name)}</strong> <span class="nw-fine">${r.weight > 0 ? "more" : "less"} (${r.weight > 0 ? "+" : ""}${r.weight})</span></span>
      <button class="btn-quiet nw-act" type="button" data-act="reset-one" data-bucket="${esc(r.bucket)}" data-key="${esc(r.key)}" aria-label="Reset ${esc(r.name)}">Reset</button></li>`).join("")}</ul>` : '<p class="nw-note">Nothing learned yet. Use More and Less on a story.</p>'}
    ${hidden.length ? `<h3 class="nw-sub">Hidden sources</h3><ul class="nw-learn">${hidden.map((k) => `<li><span>${esc((OUTLETS[k] || { outlet: k }).outlet)}</span>
      <button class="btn-quiet nw-act" type="button" data-act="unhide" data-outlet="${esc(k)}">Show again</button></li>`).join("")}</ul>` : ""}
    <div class="nw-sheet-row"><button class="btn-quiet" type="button" data-act="reset-all"${list.length || hidden.length ? "" : " disabled"}>Reset everything</button></div>`;
}

// A bottom sheet as a modal dialog inside `host`. onClick gets every button press inside it and the dialog itself.
// onClose runs when the person closes it (Close, backdrop or Escape), to give the keyboard focus back.
export function openSheet(host, ariaLabel, html, onClick, onClose) {
  host.querySelectorAll("dialog.nw-sheet").forEach((d) => { d.close?.(); d.remove(); });
  const dlg = document.createElement("dialog");
  dlg.className = "nw-sheet";
  dlg.setAttribute("aria-label", ariaLabel);
  dlg.innerHTML = `${html}<button class="btn-quiet nw-sheet-close" type="button">Close</button>`;
  const done = () => { if (dlg.open) dlg.close(); dlg.remove(); if (onClose) onClose(); };
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) { done(); return; }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.classList.contains("nw-sheet-close")) { done(); return; }
    if (onClick) onClick(b, dlg, done);
  });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); done(); });
  host.appendChild(dlg);
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  const first = dlg.querySelector("a, button");
  if (first) first.focus();
  return dlg;
}
