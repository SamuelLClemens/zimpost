// "Dark by the sun" before the first paint (DS-2D): a plain script after the stylesheet, so the page never starts
// light and then turns dark. It reads the last sunrise and sunset that js/lib/sun-dark.js worked out and kept on this
// phone; they repeat daily closely enough until that module runs again. Phone Checkup, which has no module for this,
// follows the switch through here too. Nothing is sent.
(function () {
  try {
    var s = JSON.parse(localStorage.getItem("myday.store"));
    var sun = s && s.sunDark === true && s.sunDarkSun;
    if (!sun) return;
    var day = 86400000;
    var dark = (((Date.now() - sun[0]) % day) + day) % day >= sun[1] - sun[0];
    var turn = function (holder, text) {
      var m = /\(prefers-color-scheme:\s*(dark|light)\)/.exec(text);
      if (!m) return text;
      holder.zpAsked = text; // sun-dark.js starts from what the query said at first
      return (m[1] === "dark") === dark ? "all" : "not all";
    };
    for (var i = 0; i < document.styleSheets.length; i++) {
      var rules = document.styleSheets[i].cssRules;
      for (var j = 0; j < rules.length; j++) if (rules[j].media) rules[j].media.mediaText = turn(rules[j], rules[j].media.mediaText);
    }
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (tag) { tag.media = turn(tag, tag.media); });
  } catch (e) { /* the phone decides until the page's own code runs */ }
})();
