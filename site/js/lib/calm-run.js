// Pure helpers for the Calm card: where a breathing pattern is at a given second, and the plan of a
// stretch routine. No timers and no DOM here, so they can be tested.
import { STRETCHES, BREATHS } from "./calm-data.js";

// Seconds into a pattern (any number >= 0). Returns { name, left, total, cycle } for that moment.
export function phaseAt(patternId, t) {
  const p = BREATHS[patternId];
  if (!p) return null;
  const total = p.phases.reduce((a, [, s]) => a + s, 0);
  let at = Math.floor(Math.max(0, t)) % total;
  for (const [name, secs] of p.phases) {
    if (at < secs) return { name, left: secs - at, total: secs, cycle: Math.floor(Math.max(0, t) / total) };
    at -= secs;
  }
  return null;
}

export const PHASE_TEXT = { in: "Breathe in", hold: "Hold", out: "Breathe out" };

// The stretches of a routine, in order, with their seconds. [] for an unknown routine.
export function routine(id) {
  const r = STRETCHES[id];
  return r ? r.items.map((s) => ({ name: s.name, secs: s.secs, steps: s.steps })) : [];
}

export const routineSeconds = (id) => routine(id).reduce((a, s) => a + s.secs, 0);

export function clockText(secs) {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
