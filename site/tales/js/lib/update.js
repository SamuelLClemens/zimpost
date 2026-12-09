// Update delivery for this section (copied in shape from site/js/lib/update.js, own message names
// so Zimpost and this section never answer each other). On return to the app: read asset-manifest.json
// with no-store; a new version registers sw.js?v=<version>, which installs and WAITS. This page asks
// the waiting worker to take over only while nothing is unsaved; a page with typed text shows
// "Update ready" and keeps its release until the person leaves, returns clean, or taps the chip.
async function latestVersion() {
  const res = await fetch("asset-manifest.json", { cache: "no-store" });
  if (!res.ok) throw new Error("manifest");
  return (await res.json()).version;
}

function versionOf(worker) {
  return worker ? new URL(worker.scriptURL).searchParams.get("v") : null;
}

export function initUpdates({ onVersion, onReady, isDirty }) {
  if (!("serviceWorker" in navigator)) {
    latestVersion().then(onVersion).catch(() => {});
    return;
  }
  const sw = navigator.serviceWorker;
  let hadController = Boolean(sw.controller);
  let registration = null;
  let asked = false;

  function offer(force) {
    const waiting = registration && registration.waiting;
    if (!waiting || !sw.controller) return;
    if (!force && isDirty()) {
      onReady(() => { asked = true; offer(true); });
      return;
    }
    waiting.postMessage({ type: "tales-activate", dirty: isDirty(), force: Boolean(force) });
  }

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
      watch(await sw.register(`sw.js?v=${latest}`, { scope: "./" }));
      onVersion(versionOf(registration.active) || latest);
      offer(false);
    } catch (err) {
      // Offline or blocked: keep running what is installed.
    }
  }

  sw.addEventListener("message", (event) => {
    const data = event.data || {};
    if (data.type === "tales-dirty?" && event.ports && event.ports[0]) event.ports[0].postMessage({ dirty: isDirty() });
  });
  if (sw.startMessages) sw.startMessages();

  sw.addEventListener("controllerchange", () => {
    if (!hadController) {
      hadController = true;
      if (registration) onVersion(versionOf(registration.active) || "");
      return;
    }
    if (asked || !isDirty()) location.reload();
    else onReady(() => location.reload());
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
    else offer(false);
  });
  check();
}
