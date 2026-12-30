// Update delivery for every install (iOS has no install prompt): on return to the app, read
// asset-manifest.json with no-store; a new version registers sw.js?v=<version>, which installs and
// then waits (see sw.js). This page asks the waiting worker to take over only while it holds no
// unsaved input (and says so in the request); the worker also asks every other open window. A page with typed text keeps its
// release and shows "Update ready"; the move happens when the person leaves or returns to the app
// with nothing unsaved, or taps the chip. A reload follows the take-over, never the other way round.
async function latestVersion() {
  const res = await fetch("asset-manifest.json", { cache: "no-store" });
  if (!res.ok) throw new Error("manifest");
  return (await res.json()).version;
}

function versionOf(worker) {
  return worker ? new URL(worker.scriptURL).searchParams.get("v") : null;
}

// isHeld: a restore is previewed or being written. Then nothing reloads the page, not even a tap on the chip.
export function initUpdates({ onVersion, onReady, isDirty, isHeld = () => false }) {
  if (!("serviceWorker" in navigator)) {
    latestVersion().then(onVersion).catch(() => {});
    return;
  }
  const sw = navigator.serviceWorker;
  let hadController = Boolean(sw.controller);
  let registration = null;
  let asked = false;     // the person tapped "Update ready": reload even with unsaved input

  // A worker is waiting: ask it to take over if nothing is unsaved, otherwise offer the chip.
  function offer(force) {
    const waiting = registration && registration.waiting;
    if (!waiting || !sw.controller) return;   // a first install activates by itself
    if (isHeld() || (!force && isDirty())) {
      onReady(() => { if (isHeld()) return; asked = true; offer(true); });
      return;
    }
    waiting.postMessage({ type: "zp-activate", dirty: isDirty(), force: Boolean(force) });
  }

  // register() resolves before the new worker has finished installing, so follow it to "installed".
  function watch(reg) {
    if (reg === registration) return;
    registration = reg;
    const follow = (worker) => {
      if (worker) worker.addEventListener("statechange", () => { if (worker.state === "installed") offer(false); });
    };
    reg.addEventListener("updatefound", () => follow(reg.installing));
    follow(reg.installing);
  }

  async function check() {
    try {
      const latest = await latestVersion();
      watch(await sw.register(`sw.js?v=${latest}`));
      onVersion(versionOf(registration.active) || latest);
      offer(false);   // a worker may already be waiting from an earlier visit
    } catch (err) {
      // Offline or blocked: keep running what is installed.
    }
  }

  // The worker asks every window before it takes over. Answer for this page.
  sw.addEventListener("message", (event) => {
    const data = event.data || {};
    if (data.type === "zp-dirty?" && event.ports && event.ports[0]) event.ports[0].postMessage({ dirty: isDirty() });
  });
  if (sw.startMessages) sw.startMessages();

  sw.addEventListener("controllerchange", () => {
    if (!hadController) {   // first install claiming the page, nothing to reload
      hadController = true;
      if (registration) onVersion(versionOf(registration.active) || "");
      return;
    }
    // Normally only reached after this page (and every other window) answered "clean".
    if (!isHeld() && (asked || !isDirty())) location.reload();
    else onReady(() => { if (!isHeld()) location.reload(); });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
    else offer(false);   // leaving the app with nothing unsaved: move now, unseen
  });
  check();
}
