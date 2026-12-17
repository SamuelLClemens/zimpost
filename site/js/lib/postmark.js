// The Postmark (ZP-DONE-FEEL): finishing a task stamps a round postmark with the date, next to an Undo button.
// Self-contained so any screen can use it (Today now, the redesigned home later): `done` shows the stamp and Undo,
// `fail` says in plain words that something did not work. One bar at a time, fixed to the screen so nothing moves.
// Calm rules: no sound, no streak, no counter. Under reduced motion the stamp is still (postmark.css).
import { t, d } from "./i18n.js";

const MS = 10 * 1000;
let el = null;
let timer = 0;

const stop = () => { if (timer) { clearTimeout(timer); timer = 0; } };
const arm = (ms) => { stop(); timer = setTimeout(hide, ms); };

// A tab switch drops the page the bar sat in; the fixed bar moves to the body and stays.
if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => { if (el && el.parentNode !== document.body) document.body.appendChild(el); });
}

export function hide() {
  stop();
  if (el && el.parentNode) el.parentNode.removeChild(el);
  el = null;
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
  hide();
  el = document.createElement("div");
  el.className = "pm";
  el.dataset.kind = kind;
  el.setAttribute("role", kind === "fail" ? "alert" : "status");
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  const hold = () => stop();
  const release = () => arm(ms);
  el.addEventListener("pointerdown", hold);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("focusin", hold);
  el.addEventListener("focusout", release);
  // Placed right after `after` in the page order, so a keyboard user is one Tab from Undo; the bar itself is fixed.
  if (after && after.isConnected && after.parentNode) after.after(el);
  else document.body.appendChild(el);
  return el;
}

function fill(bar, kids, ms) {
  // The bar is in the page first and filled a moment later, so a screen reader announces the new text.
  setTimeout(() => { if (el === bar) { bar.append(...kids); } }, 60);
  arm(ms);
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
    stop();
    try {
      await opts.undo();
    } catch (err) {
      fail(t("postmark.undoFailed", { title: opts.title }), { after: opts.after, retry: () => done({ ...opts, ms }) });
      return;
    }
    if (el !== bar) return;
    bar.replaceChildren(text(t("postmark.undone", { title: opts.title })));
    arm(2500);
    if (opts.onUndone) opts.onUndone();
  });
  fill(bar, [mark, text(t("postmark.done", { title: opts.title })), undo], ms);
}

// opts: after (element), retry (a function: "Try again" shows when given).
export function fail(message, opts = {}) {
  const bar = open("fail", 20 * 1000, opts.after);
  const kids = [text(message)];
  if (opts.retry) kids.push(button(t("postmark.tryAgain"), () => { hide(); opts.retry(); }));
  kids.push(button(t("postmark.dismiss"), hide));
  fill(bar, kids, 20 * 1000);
}
