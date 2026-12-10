// Word timing v1: a line has a start and an end (seconds); its words share that span in proportion to
// their length. Pure functions, no DOM, so scripts/test_tales_timing.js runs them in jsc and node.
// Words are split on white space in reading order of the text, so a right-to-left line (Hebrew) keeps
// its logical order: word 0 is the first word spoken, wherever the page draws it.
export function splitWords(text) {
  return String(text).split(/\s+/).filter(Boolean);
}

function weight(word) {
  return Math.max(1, Array.from(word).length);
}

// One entry per word: {i, word, start, end}. Spans touch with no gap and cover [start, end] exactly.
export function wordTimes(text, start, end) {
  const words = splitWords(text);
  if (!words.length || !(end > start)) return [];
  const total = words.reduce((sum, w) => sum + weight(w), 0);
  const out = [];
  let acc = 0;
  words.forEach((word, i) => {
    const a = start + (end - start) * (acc / total);
    acc += weight(word);
    const b = i === words.length - 1 ? end : start + (end - start) * (acc / total);
    out.push({ i, word, start: a, end: b });
  });
  return out;
}

// Index of the word being spoken at time t, or -1 before the line, after it, or when there are no words.
export function activeWord(times, t) {
  for (const w of times) if (t >= w.start && t < w.end) return w.i;
  return -1;
}

// Check a story's timing block. Returns {lines: {id: [start, end]}} or null when it cannot be trusted:
// numbers only, each line start < end, lines in order and not overlapping, ids unique and known.
export function parseTiming(block, knownIds) {
  if (!block || block.v !== 1 || !block.lines || typeof block.lines !== "object") return null;
  const lines = {};
  let last = 0;
  for (const id of knownIds) {
    const pair = block.lines[id];
    if (pair === undefined) continue;
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    const [a, b] = pair;
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || !(b > a) || a < last) return null;
    lines[id] = [a, b];
    last = b;
  }
  for (const id of Object.keys(block.lines)) if (!knownIds.includes(id)) return null;
  return { lines };
}

// Id of the line spoken at time t (parsed timing from parseTiming), or null.
export function lineAt(timing, t) {
  for (const id of Object.keys(timing.lines)) {
    const [a, b] = timing.lines[id];
    if (t >= a && t < b) return id;
  }
  return null;
}
