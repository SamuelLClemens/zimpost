// Import this module in a test that reaches code which speaks through the string layer (js/lib/i18n.js).
// It loads the English file the way the page does, so the test sees the same words.
import { setStrings } from "../site/js/lib/i18n.js";
setStrings(JSON.parse(read("site/strings/en.json")));
