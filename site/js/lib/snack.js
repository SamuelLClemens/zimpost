// Undo bar (ZP-UI4): one bar above the tabs after a remove. It stays 10 seconds, and starts the 10
// seconds again while a finger or the keyboard is on it. Undo runs the caller's function once; after
// that, or when the time is up, the bar goes. The removed data stays in the list's stored log and in the bin screen
// (ZP-UI4b), so a missed Undo erases nothing. A tab switch moves the bar out of the page that is dropped and keeps its time. One bar at a time: a new one replaces it.
export const MS = 10 * 1000;

let el = null;
let timer = 0;

function stop() { if (timer) { clearTimeout(timer); timer = 0; } }
function arm(ms) { stop(); timer = setTimeout(hide, ms); }

// The page the bar sat in is dropped on a tab switch; the fixed bar moves to the body and stays.
if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => { if (el && el.parentNode !== document.body) document.body.appendChild(el); });
}

export function isShown() { return Boolean(el); }

export function hide() {
  stop();
  if (el && el.parentNode) el.parentNode.removeChild(el);
  el = null;
}

// text: what happened ("Removed Milk"). undo: async function that puts it back.
// opts.after: an element the bar is placed right after in the page order, so a keyboard user a few Tabs
// from the removed row reaches Undo (the bar itself is fixed, so it still sits above the tabs).
export function show(text, undo, opts = {}) {
  const ms = opts.ms || MS;
  hide();
  el = document.createElement("div");
  el.className = "snack";
  el.setAttribute("role", "status");
  const p = document.createElement("span");
  p.className = "snack-t";
  p.dir = "auto"; // an item typed in another direction reads in its own order
  p.textContent = text;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "snack-undo";
  b.textContent = "Undo";
  let used = false;
  b.addEventListener("click", async () => {
    if (used) return;
    used = true;
    stop();
    try { await undo(); } finally { hide(); }
  });
  el.append(p, b);
  const hold = () => stop();
  const release = () => arm(ms);
  el.addEventListener("pointerdown", hold);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("focusin", hold);
  el.addEventListener("focusout", release);
  if (opts.after && opts.after.isConnected && opts.after.parentNode) opts.after.after(el);
  else document.body.appendChild(el);
  arm(ms);
}
