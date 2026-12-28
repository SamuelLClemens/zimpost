// Opening a search result at the thing itself (FIND-1). The result links to the card's own page; this
// finds the item there once the card has drawn, using the card's own buttons. It never ticks, edits or
// deletes. The target is held in memory only, never in the address.
let day = null;

// The calendar cards ask once which day to show (kind: "calendar" or "mycal").
export function takeDay(card) {
  if (!day || day.card !== card || Date.now() - day.at > 10000) return "";
  const { date } = day;
  day = null;
  return date;
}

let timer = 0;
export function open(target) {
  const { cid, id, kind, date } = target;
  const card = target.card || (kind === "event" ? "calendar" : "");
  day = date && card ? { card, date, at: Date.now() } : null;
  clearInterval(timer);
  const start = Date.now();
  let shown = null;
  let closed = false;
  let widened = false;
  timer = setInterval(() => {
    // Keeps looking for 3 s after the first hit: a card may draw again when a late part arrives.
    if (Date.now() - start > 6000 || (shown && Date.now() - start > 3000)) { clearInterval(timer); return; }
    const host = document.querySelector(`.page[data-path="/c/${CSS.escape(cid)}"]:not([hidden])`);
    if (!host) return;
    // The list row wins over another place that shows the same thing (the calendar's time grid).
    const at = `[data-id="${CSS.escape(id)}"]`;
    const el = host.querySelector(`li${at}, li ${at}`) || host.querySelector(at);
    if (kind === "note" && !card) {
      if (el && el.classList.contains("nts-item")) { el.click(); clearInterval(timer); return; }
      // Another note is open (saved and closed with its own Done), or the list is short or in a folder.
      const done = host.querySelector(".nts-ed [data-act=done]");
      if (done) { if (!closed) done.click(); closed = true; return; }
      const chip = host.querySelector('.nts-chip[data-view="all"][aria-pressed="false"]');
      if (chip) { chip.click(); return; }
      const more = host.querySelector(".nts-more");
      if (more && !widened) { widened = true; more.click(); }
      return;
    }
    if (!el) return;
    const row = el.closest("li") || el;
    if (row === shown) return;
    const fold = row.closest("details");
    if (fold) fold.open = true;
    row.classList.add("find-hit");
    row.scrollIntoView({ block: "center" });
    const focus = row.querySelector("input, button") || el;
    focus.focus({ preventScroll: true });
    // The first tap or key after that belongs to the person: never take the focus back.
    if (!shown) for (const type of ["pointerdown", "keydown"]) addEventListener(type, () => clearInterval(mine), { once: true, capture: true });
    shown = row;
  }, 80);
  const mine = timer;
}
