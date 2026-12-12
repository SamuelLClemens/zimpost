// Update delivery for every install (iOS has no install prompt): on return to the app, read
// asset-manifest.json with no-store; a new version registers sw.js?v=<version>. The new worker
// takes over, and the page reloads only when no input is unsaved, otherwise it shows "Update ready".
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
  let hadController = Boolean(navigator.serviceWorker.controller);
  let registration = null;

  async function check() {
    try {
      const latest = await latestVersion();
      registration = await navigator.serviceWorker.register(`sw.js?v=${latest}`);
      onVersion(versionOf(registration.active) || latest);
    } catch (err) {
      // Offline or blocked: keep running what is installed.
    }
  }

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) {   // first install claiming the page, nothing to reload
      hadController = true;
      if (registration) onVersion(versionOf(registration.active) || "");
      return;
    }
    if (isDirty()) onReady(() => location.reload());
    else location.reload();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });
  check();
}
