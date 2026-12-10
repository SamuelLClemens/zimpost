// Runs with: jsc -m scripts/test_tales_timing.js (node with scripts/node_shims.mjs in CI). Word timing v1 and the
// story format of the tales section (slice NR-3), including the made-up line times of the test story.
import { splitWords, wordTimes, activeWord, parseTiming, lineAt } from "../site/tales/js/lib/timing.js";
import { parseStory, validId, pick, langOf } from "../site/tales/js/lib/story.js";

let failed = 0;
function eq(label, got, want) { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) failed++; print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`); }
const near = (a, b) => Math.abs(a - b) < 1e-9;

eq("split on any white space", splitWords("  The  moon\tslept\n "), ["The", "moon", "slept"]);
eq("empty text has no words", splitWords("   "), []);
const wt = wordTimes("aa bbbb cc", 0, 8);
eq("spans share the time by length", wt.map((w) => [w.start, w.end]), [[0, 2], [2, 6], [6, 8]]);
eq("no spans without words or time", [wordTimes("", 0, 1), wordTimes("a", 2, 2), wordTimes("a", 3, 2)], [[], [], []]);
eq("spans touch and cover the line exactly", wt.every((w, i) => i === 0 || near(w.start, wt[i - 1].end)) && wt[0].start === 0 && wt[2].end === 8, true);
eq("word at a time", [-1, 0, 1.99, 2, 5.99, 6, 7.99, 8, 20].map((x) => activeWord(wt, x)), [-1, 0, 0, 1, 1, 2, 2, -1, -1]);
eq("no words, no active word", activeWord([], 1), -1);

// Hebrew: the words stay in logical order, so index 0 is the first word spoken (drawn on the right).
const he = wordTimes("הירח היה עייף מאוד.", 0, 3.6);
eq("hebrew words in order", he.map((w) => w.word), ["הירח", "היה", "עייף", "מאוד."]);
eq("hebrew starts ascend and cover the line", he.every((w, i) => i === 0 || w.start > he[i - 1].start) && near(he[3].end, 3.6), true);
eq("a surrogate pair counts as one letter", wordTimes("😀 ab", 0, 3).map((w) => w.end), [1, 3]);

const ids = ["l1", "l2", "l3"];
eq("good timing parses", parseTiming({ v: 1, lines: { l1: [0, 1], l2: [1, 2.5] } }, ids), { lines: { l1: [0, 1], l2: [1, 2.5] } });
eq("end before start is refused", parseTiming({ v: 1, lines: { l1: [2, 1] } }, ids), null);
eq("overlap is refused", parseTiming({ v: 1, lines: { l1: [0, 2], l2: [1, 3] } }, ids), null);
eq("unknown line id is refused", parseTiming({ v: 1, lines: { zz: [0, 1] } }, ids), null);
eq("text instead of numbers is refused", parseTiming({ v: 1, lines: { l1: ["0", "1"] } }, ids), null);
eq("wrong version or shape is refused", [parseTiming({ v: 2, lines: {} }, ids), parseTiming(null, ids), parseTiming({ v: 1 }, ids)], [null, null, null]);
const tm = parseTiming({ v: 1, lines: { l1: [0, 1], l2: [1, 2] } }, ids);
eq("line at a time", [-1, 0, 0.5, 1, 1.99, 2, 9].map((x) => lineAt(tm, x)), [null, "l1", "l1", "l2", "l2", null, null]);

eq("story ids", [validId("test-1"), validId("../x"), validId("A"), validId(""), validId(5)], [true, false, false, false, false]);
eq("localized value", [pick({ en: "a", he: "b" }, "he"), pick({ en: "a" }, "he"), pick("plain", "he"), pick(null, "en"), langOf({ en: "a" }, "he"), langOf({}, "en")], ["b", "a", "plain", "", "en", ""]);

const raw = JSON.parse(read("site/tales/stories/test-1/story.json"));
const story = parseStory(raw, "test-1");
eq("test story parses", Boolean(story) && story.pages.length, 3);
eq("test story is marked made up", story.madeUp, true);
eq("every line has English and Hebrew", story.pages.every((p) => p.lines.every((l) => l.text.en && l.text.he)), true);
eq("every line has a made-up time", story.pages.every((p) => p.lines.every((l) => story.timing.lines[l.id])), true);
eq("wrong id, bad shape and duplicate line ids are refused", [parseStory(raw, "other"), parseStory({ v: 1, id: "x", title: "t", pages: [] }, "x"),
  parseStory({ v: 1, id: "x", title: "t", pages: [{ id: "p", lines: [{ id: "a", text: { en: "x" } }, { id: "a", text: { en: "y" } }] }] }, "x")], [null, null, null]);
eq("a bad timing block is dropped, the story stays", parseStory({ ...raw, timing: { v: 1, lines: { l1: [5, 1] } } }, "test-1").timing, null);
// Words light in order across the whole made-up timeline, English and Hebrew.
for (const lang of ["en", "he"]) {
  const seq = [];
  for (let t = 0; t < 14; t += 0.05) {
    const id = lineAt(story.timing, t);
    if (!id) continue;
    const line = story.pages.flatMap((p) => p.lines).find((l) => l.id === id);
    const [a, b] = story.timing.lines[id];
    const i = activeWord(wordTimes(pick(line.text, lang), a, b), t);
    if (i >= 0 && (!seq.length || seq[seq.length - 1] !== `${id}:${i}`)) seq.push(`${id}:${i}`);
  }
  const ok = seq.every((s, k) => { if (!k) return true; const [pl, pi] = seq[k - 1].split(":"), [l, i] = s.split(":"); return pl === l ? +i === +pi + 1 : +i === 0; });
  eq(`${lang}: every word lights once, in order`, ok && seq.length, ok ? story.pages.flatMap((p) => p.lines).reduce((n, l) => n + splitWords(pick(l.text, lang)).length, 0) : -1);
}
eq("no em dash in the test story", JSON.stringify(raw).includes(String.fromCharCode(0x2014)), false);
if (failed) throw new Error(`${failed} failed`);
print("all passed");
