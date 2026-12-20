// The Postmark (ZP-DONE-FEEL): finishing a task stamps a round postmark with the date, next to an Undo button.
// Self-contained so any screen can use it (Today now, the redesigned home later): `done` shows the stamp and Undo,
// `fail` says in plain words that something did not work. One bar at a time, fixed to the screen so nothing moves.
// Calm rules: no sound, no streak, no counter. Under reduced motion the stamp is still (postmark.css).
import { t, d } from "./i18n.js";
import { claim, free } from "./bar-slot.js";

const MS = 10 * 1000;
// Two bars can exist at once (the Postmark and a failure); bar-slot.js shows the higher one, the other waits.
const S = { done: { el: null, timer: 0 }, fail: { el: null, timer: 0 } };

const stop = (kind) => { const x = S[kind]; if (x.timer) { clearTimeout(x.timer); x.timer = 0; } };
const arm = (kind, ms) => { stop(kind); S[kind].timer = setTimeout(() => hide(kind), ms); };

// A tab switch drops the page the bar sat in; the fixed bar moves to the body and stays.
if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => { for (const k of Object.keys(S)) { const el = S[k].el; if (el && el.parentNode !== document.body) document.body.appendChild(el); } });
}

// hide("done"), hide("fail"), or hide() for both.
export function hide(kind) {
  if (!kind) { hide("done"); hide("fail"); return; }
  stop(kind);
  const el = S[kind].el;
  if (el) free(kind, el);
  if (el && el.parentNode) el.parentNode.removeChild(el);
  S[kind].el = null;
}

const escXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// The stamp alone, as an SVG string: two rings, the month, the day, one word. Decoration: hidden from
// screen readers (the text beside it says "done").
function stampSvg(date = new Date()) {
  const month = escXml(d(date, { month: "short" }).toLocaleUpperCase().replace(/\.$/, ""));
  const day = escXml(d(date, { day: "numeric" }));
  const word = escXml(t("postmark.stampWord").toLocaleUpperCase());
  return `<svg class="pm-svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle class="pm-r1" cx="32" cy="32" r="29"/><circle class="pm-r2" cx="32" cy="32" r="24"/><text class="pm-mo" x="32" y="20" text-anchor="middle">${month}</text><text class="pm-day" x="32" y="40" text-anchor="middle">${day}</text><text class="pm-wd" x="32" y="51" text-anchor="middle">${word}</text></svg>`;
}

function button(label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "pm-btn";
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

function open(kind, ms, after) {
  hide(kind);
  const el = document.createElement("div");
  S[kind].el = el;
  el.className = "pm";
  el.dataset.kind = kind;
  el.setAttribute("role", kind === "fail" ? "alert" : "status");
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(kind); });
  const hold = () => stop(kind);
  const release = () => arm(kind, ms);
  el.addEventListener("pointerdown", hold);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("focusin", hold);
  el.addEventListener("focusout", release);
  // One bar place (bar-slot.js): while a higher bar is up this one waits, and its clock waits too.
  el.addEventListener("bar:hold", hold);
  el.addEventListener("bar:show", release);
  // Placed right after `after` in the page order, so a keyboard user is one Tab from Undo; the bar itself is fixed.
  if (after && after.isConnected && after.parentNode) after.after(el);
  else document.body.appendChild(el);
  claim(kind, el);
  return el;
}

function fill(kind, bar, kids, ms) {
  // The bar is in the page first and filled a moment later, so a screen reader announces the new text.
  setTimeout(() => { if (S[kind].el === bar) { bar.append(...kids); } }, 60);
  if (!bar.hidden) arm(kind, ms); // a bar that waits for a higher one starts its clock when it is shown
}

function text(str) {
  const p = document.createElement("span");
  p.className = "pm-t";
  p.dir = "auto"; // a title typed in another direction reads in its own order
  p.textContent = str;
  return p;
}

// opts: title (the task), undo (async: puts it back), onUndone (called after a good undo), after (element), date, ms.
export function done(opts) {
  const ms = opts.ms || MS;
  const bar = open("done", ms, opts.after);
  const mark = document.createElement("span");
  mark.className = "pm-stamp";
  mark.innerHTML = stampSvg(opts.date || new Date());
  let used = false;
  const undo = button(t("postmark.undo"), async () => {
    if (used) return;
    used = true;
    stop("done");
    try {
      await opts.undo();
    } catch (err) {
      fail(t("postmark.undoFailed", { title: opts.title }), { after: opts.after, retry: () => done({ ...opts, ms }) });
      return;
    }
    if (S.done.el !== bar) return;
    bar.replaceChildren(text(t("postmark.undone", { title: opts.title })));
    arm("done", 2500);
    if (opts.onUndone) opts.onUndone();
  });
  fill("done", bar, [mark, text(t("postmark.done", { title: opts.title })), undo], ms);
}

// opts: after (element), retry (a function: "Try again" shows when given).
export function fail(message, opts = {}) {
  const bar = open("fail", 20 * 1000, opts.after);
  const kids = [text(message)];
  if (opts.retry) kids.push(button(t("postmark.tryAgain"), () => { hide("fail"); opts.retry(); }));
  kids.push(button(t("postmark.dismiss"), () => hide("fail")));
  fill("fail", bar, kids, 20 * 1000);
}
