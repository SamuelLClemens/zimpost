// Runs before the first paint (a plain script at the end of the body, before the module): on a wide screen that opens on Today, mark the page so
// the header and main already have their wide width and nothing moves when the tiles arrive (ZP-TILES-INFO, layout
// shift). today.js removes the mark once its own stack holds the width (css/grid.css).
(function () {
  try {
    var h = location.hash;
    if ((h === "" || h === "#" || h === "#/") && window.matchMedia("(min-width: 900px)").matches) document.documentElement.dataset.wide = "1";
  } catch (e) { /* the page just keeps its narrow start */ }
})();
