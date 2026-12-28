// Hands a text file to the person: the share sheet where the phone offers one (iPhone: Save to Files,
// Notes, Mail), otherwise a normal download. Nothing leaves the device unless the person sends it on.
// Answers "shared", "cancelled", "downloaded", or "unshared": the share sheet failed and a download was
// only tried, so a caller must not count the file as saved.
export async function saveText(filename, text, type = "text/markdown") {
  const blob = new Blob([text], { type });
  let failed = false;
  try {
    const file = new File([blob], filename, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      failed = true;
      await navigator.share({ files: [file], title: filename });
      return "shared";
    }
  } catch (err) {
    if (err && err.name === "AbortError") return "cancelled";
    // No share sheet here: fall through to a download.
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return failed ? "unshared" : "downloaded";
}

// "2026-12-03" for file names, in local time.
export function stamp(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
