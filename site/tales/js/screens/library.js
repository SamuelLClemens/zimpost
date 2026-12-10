// Library screen: the list of stories. Each entry is a link to #/read/<id>. Titles use textContent.
import { loadLibrary, pick, langOf } from "../lib/story.js";
import { t, currentLang } from "../lib/i18n.js";

export async function renderLibrary(host) {
  host.replaceChildren();
  let stories = [];
  try { stories = await loadLibrary(); } catch (err) { /* offline: show the empty note */ }
  if (!stories.length) {
    const p = document.createElement("p");
    p.className = "note";
    p.textContent = t("library_empty");
    host.append(p);
    return;
  }
  const lang = currentLang();
  for (const s of stories) {
    const a = document.createElement("a");
    a.className = "story-card";
    a.href = `#/read/${s.id}`;
    a.dataset.story = s.id;
    const title = document.createElement("span");
    title.className = "story-title";
    title.textContent = pick(s.title, lang);
    title.lang = langOf(s.title, lang);
    a.append(title);
    if (s.madeUp) {
      const tag = document.createElement("span");
      tag.className = "story-tag";
      tag.textContent = t("test_story");
      a.append(tag);
    }
    host.append(a);
  }
}
