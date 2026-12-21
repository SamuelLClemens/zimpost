// Runs before the first paint (a plain script in the head, before the stylesheet): marks a page that uses the wide
// layout, so its header and main have their final width at once and nothing moves when the cards arrive (ZP-STEADY).
// The same list lives in js/lib/steady.js, which keeps the mark right when the page changes.
(function () {
  try {
    var h = location.hash.replace(/^#/, "");
    // Only the four stack pages (and News, below) are wide; settings, a card page, an unknown address and the rest are narrow.
    if (["", "/", "/calendar", "/lists", "/more", "/news"].indexOf(h) < 0) return;
    if (h === "/news") { document.documentElement.dataset.wide = "news"; return; }
    // A new install opens the quiz instead of these pages, and the quiz is narrow.
    var s = localStorage.getItem("myday.store");
    if (s && !/"quiz":\{"state":"pending"/.test(s)) document.documentElement.dataset.wide = "stack";
  } catch (e) { /* the page just keeps its narrow start */ }
})();
