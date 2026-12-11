// Onboarding quiz (slice 6, PLAN 6.4): seven questions, one per screen, skippable, re-runnable from Settings.
// The questions and presets are data (lib/presets.js); the logic is lib/quiz-plan.js.
import * as store from "../lib/store.js";
import * as layout from "../lib/layout.js";
import * as places from "../lib/places.js";
import { esc } from "../lib/dom.js";
import { findPlace } from "../lib/weather.js";
import { QUESTIONS, PRESETS, CARD_TITLES } from "../lib/presets.js";
import { buildSpec, arrange, diff, signature } from "../lib/quiz-plan.js";
import { renderFirstRun } from "./first-run.js";

const WORDS = { add: "Add", remove: "Remove", fold: "Fold", open: "Open", size: "Change the size of" };

export function render(root) {
  root.dataset.screen = "quiz";
  // A fresh install (state "pending") gets the four-step first run (ZP-UI6). Everyone else, and Settings, get the quiz.
  if ((store.get("quiz") || {}).state === "pending") { renderFirstRun(root); return; }
  const answers = {};
  const typed = { home: "", other: "" };
  const total = QUESTIONS.length;
  let step = 0;

  const record = () => store.get("quiz") || { state: "none" };
  const go = (hash) => { location.hash = hash; };

  function frame(inner) {
    root.innerHTML = `<section class="card qz">${inner}</section>`;
    // Chosen answers are unsaved input too: an update waits instead of reloading the quiz.
    const qz = root.querySelector(".qz");
    if (Object.keys(answers).length || typed.home || typed.other) qz.dataset.dirty = "1";
    qz.addEventListener("change", () => { qz.dataset.dirty = "1"; });
    const h = root.querySelector(".qz-q");
    if (h) h.focus({ preventScroll: true });
  }

  function skipAll() {
    if (record().state === "pending") store.set("quiz", { state: "skipped", at: Date.now() });
    go("#/");
  }

  const nav = (extra) => `<div class="qz-nav">
      ${step > 0 ? '<button type="button" class="btn-quiet qz-btn" data-back>Back</button>' : ""}${extra || ""}
    </div>
    <button type="button" class="btn-quiet qz-btn qz-skipall" data-skipall>Skip the quiz</button>`;

  function head(q) {
    return `<p class="qz-step">Question ${step + 1} of ${total}</p>
      <progress class="qz-bar" max="${total}" value="${step + 1}" aria-label="Question ${step + 1} of ${total}"></progress>
      <h2 class="qz-q" tabindex="-1">${esc(q.text)}</h2><p class="hint">${esc(q.hint || "")}</p>`;
  }

  function next() {
    step += 1;
    if (step >= total) summary(); else ask();
  }

  function ask() {
    const q = QUESTIONS[step];
    if (q.kind === "choice") {
      frame(`${head(q)}<div class="qz-opts">${q.options.map((o) =>
        `<button type="button" class="qz-opt" data-v="${esc(o.value)}" aria-pressed="${answers[q.id] === o.value}">${esc(o.label)}</button>`).join("")}</div>${nav()}`);
      root.querySelectorAll(".qz-opt").forEach((b) => b.addEventListener("click", () => { answers[q.id] = b.dataset.v; next(); }));
    } else if (q.kind === "multi") {
      const cur = answers[q.id] || {};
      frame(`${head(q)}<div class="qz-opts">${q.items.map((it) =>
        `<label class="qz-switch"><input type="checkbox" data-id="${esc(it.id)}"${cur[it.id] ? " checked" : ""}><span>${esc(it.label)}</span></label>`).join("")}</div>
        <button type="button" class="btn qz-btn" data-next>Next</button>${nav('<button type="button" class="btn-quiet qz-btn" data-decide>You decide</button>')}`);
      root.querySelector("[data-next]").addEventListener("click", () => {
        const got = {};
        root.querySelectorAll("input[data-id]").forEach((i) => { got[i.dataset.id] = i.checked; });
        answers[q.id] = got;
        next();
      });
      root.querySelector("[data-decide]").addEventListener("click", () => { delete answers[q.id]; next(); });
    } else {
      frame(`${head(q)}<form class="qz-form" novalidate>${q.fields.map((f) =>
        `<div class="field"><label for="qz-${esc(f.id)}">${esc(f.label)}</label><input id="qz-${esc(f.id)}" data-f="${esc(f.id)}" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="next" placeholder="${esc(f.placeholder)}" value="${esc(typed[f.id])}"></div>`).join("")}
        <button type="submit" class="btn qz-btn">Next</button></form>${nav('<button type="button" class="btn-quiet qz-btn" data-decide>You decide</button>')}`);
      const form = root.querySelector("form");
      const sync = () => {
        form.querySelectorAll("input").forEach((i) => { typed[i.dataset.f] = i.value.trim(); });
        // Typed text not yet saved blocks an automatic reload (update delivery rule).
        if (typed.home || typed.other || Object.keys(answers).length) root.querySelector(".qz").dataset.dirty = "1"; else delete root.querySelector(".qz").dataset.dirty;
      };
      form.addEventListener("input", sync);
      form.addEventListener("submit", (e) => { e.preventDefault(); sync(); next(); });
      root.querySelector("[data-decide]").addEventListener("click", () => { typed.home = ""; typed.other = ""; next(); });
    }
    root.querySelector("[data-back]")?.addEventListener("click", () => { step -= 1; ask(); });
    root.querySelector("[data-skipall]").addEventListener("click", skipAll);
  }

  const titles = (types) => types.map((t) => CARD_TITLES[t] || t);

  function summary() {
    const spec = buildSpec(answers);
    const preset = PRESETS[spec.preset];
    const before = layout.cards();
    const after = arrange(before, spec);
    const d = diff(before, after);
    const rec = record();
    const hasChanges = d.changes.length > 0 || d.orderChanged;
    const custom = rec.state !== "pending" && hasChanges && (rec.sig ? signature(before) !== rec.sig : true);
    const list = after.filter((c) => !c.removed && !c.hidden).map((c) => c.type).filter((t, i, a) => a.indexOf(t) === i);
    const rows = d.changes.map((c) => `<li>${WORDS[c.kind]} <strong>${esc(CARD_TITLES[c.type] || c.type)}</strong></li>`).join("") +
      (d.orderChanged ? "<li>Change the order of the cards</li>" : "");
    const names = [typed.home, ...typed.other.split(",")].map((s) => s.trim()).filter(Boolean).slice(0, 4);
    frame(`<p class="qz-step">Your Home</p><h2 class="qz-q" tabindex="-1">${esc(preset.label)}</h2><p class="hint">${esc(preset.blurb)}</p>
      <p class="qz-lead">Home will show, in this order:</p>
      <ol class="qz-cards">${titles(list).map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
      ${names.length ? `<p class="hint">${names.length} place${names.length > 1 ? "s" : ""} will be looked up for the weather.</p>` : ""}
      ${spec.notes.length ? `<p class="hint">${esc(spec.notes[0])}</p>` : ""}
      ${custom ? `<div class="qz-diff" role="group" aria-label="Changes to your Home"><p class="qz-lead">You changed Home yourself. These changes would be made:</p><ul>${rows}</ul>
        <p class="hint">Removed cards keep their data and can be brought back for 30 days. Nothing you typed is deleted.</p></div>` : ""}
      <p class="hint" id="qz-status" role="status"></p>
      <button type="button" class="btn qz-btn" data-apply>${custom ? "Apply these changes" : "Show me Today"}</button>
      <div class="qz-nav"><button type="button" class="btn-quiet qz-btn" data-back>Back</button>${custom ? '<button type="button" class="btn-quiet qz-btn" data-keep>Keep my Home as it is</button>' : ""}</div>`);
    root.querySelector("[data-back]").addEventListener("click", () => { step = total - 1; ask(); });
    root.querySelector("[data-keep]")?.addEventListener("click", () => go("#/"));
    const apply = root.querySelector("[data-apply]");
    apply.addEventListener("click", async () => {
      apply.disabled = true;
      const status = root.querySelector("#qz-status");
      if (names.length) {
        status.textContent = "Looking up your places...";
        for (const name of names) {
          try { const found = await findPlace(name); if (found) places.add(found); } catch (err) { /* offline: add it later in Settings */ }
        }
      }
      // The layout is read again here, because adding a place may have added a weather card.
      const next = arrange(layout.cards(), spec);
      layout.setCards(next);
      store.set("quiz", { state: "done", preset: spec.preset, answers: { ...answers }, at: Date.now(), sig: signature(next) });
      delete root.querySelector(".qz")?.dataset.dirty;
      go("#/");
    });
  }

  ask();
}

// A short block for Settings: re-run the quiz.
export function quizSettingsHtml() {
  const rec = store.get("quiz") || { state: "none" };
  const label = rec.state === "done" && PRESETS[rec.preset] ? `Last setup: ${PRESETS[rec.preset].label}.` : rec.state === "skipped" ? "You skipped the quiz." : "You have not taken the quiz.";
  return `<div class="card" id="quiz-card"><h2 class="pl-h">Set up Home again</h2>
    <p class="hint">${esc(label)} The quiz shows what would change and asks before it touches a Home you customised.</p>
    <a class="btn" href="#/quiz">Run the quiz</a></div>`;
}
