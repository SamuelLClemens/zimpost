// Settings line for saved stories: is this phone's storage marked persistent (slice 9d)? Safari may still
// clear site data, so the Export in the Saved view is the backup. Nothing is sent anywhere.
export function persistCardHtml() {
  return `<div class="card" id="persist-card"><h2 class="pl-h">Saved stories storage</h2>
    <p class="hint" id="persist-text" role="status">Checking...</p></div>`;
}

export async function showPersist(root) {
  const el = root.querySelector("#persist-text");
  if (!el) return;
  let text = "This browser cannot say whether storage is kept. Use Export in the Saved view of the News card as your backup.";
  try {
    if (navigator.storage && navigator.storage.persisted) {
      const yes = await navigator.storage.persisted();
      text = yes
        ? "Kept: this phone has agreed to keep Zimpost's saved stories. Export in the News card is still the backup."
        : "Not guaranteed: the phone may clear saved stories when it runs low on space. It is asked the first time you save a story. Use Export in the News card as your backup.";
    }
  } catch (err) {
    // The default text stands.
  }
  el.textContent = text;
}
