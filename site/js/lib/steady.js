// Pages that do not jump while they load (ZP-STEADY).

// The wide layout belongs to the page, not to what has arrived on it. js/early.js sets the same mark before the first
// paint and holds the same list; scripts/browser/test_steady.py fails when the two disagree.
const WIDE = { "/": "stack", "/calendar": "stack", "/lists": "stack", "/more": "stack", "/news": "news" };
export function markWide(path) {
  const root = document.documentElement;
  if (WIDE[path]) root.dataset.wide = WIDE[path]; else delete root.dataset.wide;
}

// Cards are drawn in parallel and grow when they are ready. A card stays invisible (data-wait) until every card above
// it has been drawn, so a card that grows never pushes one that can already be read.
const SLOW_RENDER = 1000;   // a card still waiting for its own data this long after it started no longer holds the rest
const GIVE_UP = 8000;       // a widget file that never answers: show everything
export function inOrder(items) {
  const show = (el) => { delete el.dataset.wait; };
  items.forEach(({ el }, i) => { if (i > 0) el.dataset.wait = "1"; });
  const all = setTimeout(() => items.forEach(({ el }) => show(el)), GIVE_UP);
  (async () => {
    for (const { el, drawn, started } of items) {
      show(el);
      await Promise.race([drawn, started.then(() => new Promise((ok) => { setTimeout(ok, SLOW_RENDER); }))]);
    }
    clearTimeout(all);
  })();
}
