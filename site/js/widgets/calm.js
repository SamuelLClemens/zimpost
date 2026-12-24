// Calm card (slice C2): guided stretch routines and slow breathing. Everything runs on the phone; the
// card sends nothing anywhere. A running session sets the card's dirty flag so an app update waits
// instead of reloading mid-session. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import { STRETCHES, BREATHS, MINUTES, NOTICE } from "../lib/calm-data.js";
import { phaseAt, PHASE_TEXT, routine, routineSeconds, clockText } from "../lib/calm-run.js";

export const manifest = {
  id: "calm",
  title: "Calm",
  icon: "calm",
  group: "me",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: false, config: {} },
  configFields: [],
  data: "doc",
  refresh: { visible: false },
  sharing: "none",
};

export async function render(host, ctx) {
  host.innerHTML = '<div class="cm"></div>';
  const root = host.firstChild;
  const st = { mode: "home", minutes: 3, breath: "relax", timer: null, t: 0, list: [], i: 0, paused: false };
  const today = () => new Date().toLocaleDateString("en-CA");
  const doneToday = () => { const d = ctx.device.get("done"); return d && d.date === today() ? d.count : 0; };
  const finish = (summary) => {
    clearInterval(st.timer);
    st.timer = null;
    delete root.dataset.dirty;
    ctx.device.set("done", { date: today(), count: doneToday() + 1 });
    st.mode = "done";
    st.summary = summary;
    paint();
  };
  const stop = () => { clearInterval(st.timer); st.timer = null; delete root.dataset.dirty; st.mode = "home"; paint(); };
  const guard = () => { if (!root.isConnected) { clearInterval(st.timer); st.timer = null; return false; } return true; };

  function paint() {
    if (st.mode === "home") {
      const n = doneToday();
      ctx.summary(n ? `${n} session${n === 1 ? "" : "s"} today` : "Stretch or breathe", false, false, n ? null : { as: "say", parts: [["span", "Stretch or breathe"]] });
      root.innerHTML = `<h3 class="cm-h">Stretch</h3><div class="cm-row">${Object.entries(STRETCHES).map(([id, r]) => `<button class="btn-quiet cm-b" type="button" data-stretch="${esc(id)}">${esc(r.label)}<span class="cm-sub">${Math.round(routineSeconds(id) / 60 * 10) / 10} min</span></button>`).join("")}</div>
        <h3 class="cm-h">Breathe</h3>
        <div class="cm-sel"><label for="cm-p">Pattern</label><select id="cm-p">${Object.entries(BREATHS).map(([id, b]) => `<option value="${esc(id)}"${id === st.breath ? " selected" : ""}>${esc(b.label)}</option>`).join("")}</select></div>
        <p class="hint" id="cm-note">${esc(BREATHS[st.breath].note)}</p>
        <div class="cm-row" role="group" aria-label="Minutes">${MINUTES.map((m) => `<button class="btn-quiet cm-b${m === st.minutes ? " is-on" : ""}" type="button" data-min="${m}" aria-pressed="${m === st.minutes}">${m} min</button>`).join("")}</div>
        <button class="btn" type="button" data-act="breathe">Start breathing</button>
        <p class="hint">${esc(NOTICE)}</p>`;
    } else if (st.mode === "stretch") {
      const s = st.list[st.i];
      ctx.summary(`${s.name}, ${st.i + 1} of ${st.list.length}`);
      root.innerHTML = `<p class="cm-count">${st.i + 1} of ${st.list.length}</p><h3 class="cm-name">${esc(s.name)}</h3>
        <p class="cm-clock" role="timer" aria-live="off">${clockText(s.secs - st.t)}</p>
        <ol class="cm-steps">${s.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
        <div class="cm-row"><button class="btn-quiet cm-b" type="button" data-act="prev"${st.i === 0 ? " disabled" : ""}>Back</button>
        <button class="btn-quiet cm-b" type="button" data-act="pause">${st.paused ? "Resume" : "Pause"}</button>
        <button class="btn-quiet cm-b" type="button" data-act="next">${st.i === st.list.length - 1 ? "Finish" : "Next"}</button>
        <button class="btn-quiet cm-b" type="button" data-act="stop">Stop</button></div>`;
    } else if (st.mode === "breathe") {
      const ph = phaseAt(st.breath, st.t);
      ctx.summary(`Breathing, ${clockText(st.minutes * 60 - st.t)} left`);
      root.innerHTML = `<div class="cm-orb is-${esc(ph.name)}" data-css="--cm-dur:${ph.total}s" aria-hidden="true"></div>
        <p class="cm-phase" role="status">${esc(PHASE_TEXT[ph.name])}</p><p class="cm-clock" role="timer" aria-live="off">${clockText(st.minutes * 60 - st.t)}</p>
        <div class="cm-row"><button class="btn-quiet cm-b" type="button" data-act="stop">Stop</button></div>`;
    } else {
      ctx.summary("Well done");
      root.innerHTML = `<h3 class="cm-name">Well done</h3><p class="cm-note">${esc(st.summary)}</p><button class="btn" type="button" data-act="home">Back</button>`;
    }
  }

  // Updates only the changing text each second, so buttons keep focus.
  function tickText() {
    const clock = root.querySelector(".cm-clock");
    if (st.mode === "stretch") { if (clock) clock.textContent = clockText(st.list[st.i].secs - st.t); }
    else if (st.mode === "breathe") {
      const ph = phaseAt(st.breath, st.t);
      const orb = root.querySelector(".cm-orb");
      const was = orb && orb.dataset.phase;
      if (orb && was !== ph.name + ph.total + ph.cycle) {
        orb.className = `cm-orb is-${ph.name}`;
        orb.style.setProperty("--cm-dur", `${ph.total}s`);
        orb.dataset.phase = ph.name + ph.total + ph.cycle;
        root.querySelector(".cm-phase").textContent = PHASE_TEXT[ph.name];
      }
      if (clock) clock.textContent = clockText(st.minutes * 60 - st.t);
    }
  }

  function run(onEnd) {
    root.dataset.dirty = "1";
    clearInterval(st.timer);
    st.last = Date.now();
    st.timer = setInterval(() => {
      if (!guard()) return;
      // Count clock seconds, not ticks: a throttled background timer must not slow the session.
      const now = Date.now();
      if (st.paused) { st.last = now; return; }
      const add = Math.floor((now - st.last) / 1000);
      if (add < 1) return;
      st.last += add * 1000;
      st.t += add;
      if (onEnd()) return;
      tickText();
    }, 1000);
  }

  function startStretch(id) {
    st.list = routine(id);
    st.i = 0; st.t = 0; st.paused = false; st.mode = "stretch";
    paint();
    run(() => {
      if (st.t < st.list[st.i].secs) return false;
      if (st.i === st.list.length - 1) { finish(`${st.list.length} stretches done.`); return true; }
      st.i += 1; st.t = 0; paint();
      return true;
    });
  }

  function startBreath() {
    st.t = 0; st.paused = false; st.mode = "breathe";
    paint();
    const orb = root.querySelector(".cm-orb");
    if (orb) orb.dataset.phase = "start";
    run(() => { if (st.t < st.minutes * 60) return false; finish(`${st.minutes} minute${st.minutes === 1 ? "" : "s"} of slow breathing.`); return true; });
  }

  root.addEventListener("change", (e) => {
    if (e.target.id === "cm-p") { st.breath = e.target.value in BREATHS ? e.target.value : "relax"; root.querySelector("#cm-note").textContent = BREATHS[st.breath].note; }
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.stretch) startStretch(b.dataset.stretch);
    else if (b.dataset.min) { st.minutes = Number(b.dataset.min); paint(); }
    else if (b.dataset.act === "breathe") startBreath();
    else if (b.dataset.act === "stop") stop();
    else if (b.dataset.act === "home") { st.mode = "home"; paint(); }
    else if (b.dataset.act === "pause") { st.paused = !st.paused; b.textContent = st.paused ? "Resume" : "Pause"; }
    else if (b.dataset.act === "next") {
      if (st.i === st.list.length - 1) finish(`${st.list.length} stretches done.`); else { st.i += 1; st.t = 0; paint(); }
    } else if (b.dataset.act === "prev" && st.i > 0) { st.i -= 1; st.t = 0; paint(); }
  });
  paint();
}
