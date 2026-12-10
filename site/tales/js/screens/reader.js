// Reader screen: one page at a time. Turn by tap (the forward half of the page goes on, the other half
// goes back; right to left mirrors it), by swipe, by the two buttons, or by the arrow keys.
// Highlight: setTime(seconds) lights the word being spoken (timing.js, v1) and marks earlier words said.
// A made-up clock (the Play button) drives it for the test story; a real recording drives it later (NR-10).
import { loadStory, pick, langOf } from "../lib/story.js";
import { wordTimes, activeWord, lineAt } from "../lib/timing.js";
import { t, currentLang } from "../lib/i18n.js";

const SWIPE_PX = 40;
const TAP_PX = 10;
let state = null;   // { story, page, lines: {id: {el, words: [span], times}}, host, raf }

const isRtl = () => document.documentElement.dir === "rtl";

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function buildPage(s) {
  const page = s.story.pages[s.page];
  const stage = s.host.querySelector(".page");
  stage.replaceChildren();
  s.lines = {};
  const lang = currentLang();
  for (const line of page.lines) {
    const text = pick(line.text, lang);
    const p = el("p", "line");
    p.dataset.line = line.id;
    p.lang = langOf(line.text, lang);
    const range = s.story.timing && s.story.timing.lines[line.id];
    const times = range ? wordTimes(text, range[0], range[1]) : [];
    const words = text.split(/\s+/).filter(Boolean).map((w, i) => {
      const span = el("span", "w", w);
      span.dataset.i = String(i);
      p.append(span, document.createTextNode(" "));
      return span;
    });
    stage.append(p);
    s.lines[line.id] = { el: p, words, times };
  }
  s.host.querySelector(".pos").textContent = t("page_of", { n: s.page + 1, total: s.story.pages.length });
  s.host.querySelector(".prev").disabled = s.page === 0;
  s.host.querySelector(".next").disabled = s.page === s.story.pages.length - 1;
}

export function goTo(n) {
  const s = state;
  if (!s || n < 0 || n >= s.story.pages.length || n === s.page) return false;
  s.page = n;
  buildPage(s);
  return true;
}

// +1 forward, -1 back, in reading direction.
export function turn(delta) { return goTo(state ? state.page + delta : 0); }

// Light the words for time t (seconds into the story). follow: turn to the page of the spoken line.
export function setTime(tsec, follow = false) {
  const s = state;
  if (!s || !s.story.timing) return null;
  const id = lineAt(s.story.timing, tsec);
  if (id && follow) {
    const at = s.story.pages.findIndex((p) => p.lines.some((l) => l.id === id));
    if (at >= 0) goTo(at);
  }
  let lit = null;
  for (const [lid, L] of Object.entries(s.lines)) {
    const idx = L.times.length ? activeWord(L.times, tsec) : -1;
    L.words.forEach((w, i) => {
      const said = L.times.length && (tsec >= L.times[i].end || (idx >= 0 && i < idx));
      w.classList.toggle("on", i === idx);
      w.classList.toggle("said", Boolean(said) && i !== idx);
    });
    if (idx >= 0) lit = { line: lid, word: idx };
  }
  return lit;
}

function stop() {
  if (state && state.raf) cancelAnimationFrame(state.raf);
  if (state) { state.raf = 0; state.host.querySelector(".play").textContent = t("play"); }
}

function play() {
  const s = state;
  if (s.raf) return stop();
  const lines = Object.values(s.story.timing.lines);
  const end = lines[lines.length - 1][1];
  s.host.querySelector(".play").textContent = t("stop");
  const t0 = performance.now();
  const tick = (now) => {
    const sec = (now - t0) / 1000;
    if (sec >= end) { setTime(end + 1); return stop(); }
    setTime(sec, true);
    s.raf = requestAnimationFrame(tick);
  };
  s.raf = requestAnimationFrame(tick);
}

function wire(s) {
  const stage = s.host.querySelector(".page");
  let down = null;
  stage.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener("pointercancel", () => { down = null; });
  stage.addEventListener("pointerup", (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    const forward = isRtl() ? 1 : -1;       // a swipe toward the left turns forward in left to right
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
      turn(dx * forward > 0 ? 1 : -1);
    } else if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX) {
      const box = stage.getBoundingClientRect();
      const rightHalf = e.clientX >= box.left + box.width / 2;
      turn(rightHalf === !isRtl() ? 1 : -1);
    }
  });
  s.host.querySelector(".prev").addEventListener("click", () => turn(-1));
  s.host.querySelector(".next").addEventListener("click", () => turn(1));
  s.host.querySelector(".play").addEventListener("click", play);
  s.keys = (e) => {
    if (e.key === "ArrowRight") turn(isRtl() ? -1 : 1);
    else if (e.key === "ArrowLeft") turn(isRtl() ? 1 : -1);
  };
  document.addEventListener("keydown", s.keys);
}

export async function renderReader(host, id) {
  leaveReader();
  host.replaceChildren();
  let story;
  try { story = await loadStory(id); } catch (err) {
    host.append(el("p", "note", t("story_missing")));
    return;
  }
  const lang = currentLang();
  const head = el("header", "reader-head");
  const back = el("a", "chip back", t("back"));
  back.href = "#/";
  const title = el("h2", "reader-title", pick(story.title, lang));
  title.lang = langOf(story.title, lang);
  head.append(back, title);
  const stage = el("div", "page");
  stage.setAttribute("aria-live", "polite");
  const bar = el("div", "reader-bar");
  const prev = el("button", "chip prev", t("prev"));
  const next = el("button", "chip next", t("next"));
  const pos = el("span", "pos");
  prev.type = next.type = "button";
  bar.append(prev, pos, next);
  host.append(head, stage, bar);
  if (story.timing) {
    const play = el("button", "chip play", t("play"));
    play.type = "button";
    const note = el("p", "note", story.madeUp ? t("made_up_times") : "");
    host.append(play, note);
  }
  state = { story, page: 0, lines: {}, host, raf: 0, keys: null };
  buildPage(state);
  wire(state);
}

export function leaveReader() {
  if (!state) return;
  stop();
  document.removeEventListener("keydown", state.keys);
  state = null;
}
