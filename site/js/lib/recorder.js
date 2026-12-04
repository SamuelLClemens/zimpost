// Voice recording for Notes (slice 8b). Wraps MediaRecorder. Audio stays in this tab and is handed
// back as one Blob; nothing here touches the network. The container type is chosen with
// isTypeSupported (iPhone gives audio/mp4, most other browsers audio/webm). A recording stops by
// itself at 10 minutes. Microphone permission is asked by the browser at start; on the iPhone Home
// Screen app it may be asked again after each launch (WebKit bug 215884), so errors are explained.
export const MAX_MS = 10 * 60 * 1000;
const TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];

// The first supported type, "" when the browser can record but cannot say (it then picks its own),
// null when recording is not possible at all.
export function pickType(MR = globalThis.MediaRecorder) {
  if (!MR) return null;
  if (typeof MR.isTypeSupported !== "function") return "";
  return TYPES.find((t) => MR.isTypeSupported(t)) || "";
}

export function supported() {
  const md = globalThis.navigator && navigator.mediaDevices;
  return Boolean(md && typeof md.getUserMedia === "function" && globalThis.MediaRecorder);
}

export function friendlyError(err) {
  const name = err && err.name;
  if (name === "NotAllowedError" || name === "SecurityError") return "The microphone is blocked. Allow it for this app in the phone or browser settings, then try again.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No microphone was found on this device.";
  if (name === "NotReadableError" || name === "AbortError") return "The microphone is busy in another app. Close it and try again.";
  return "Recording could not start on this device.";
}

// "m:ss" for a length in milliseconds.
export function fmtMs(ms) {
  const s = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Starts recording. Resolves to a controller: stop() asks it to finish; done resolves once with
// { blob, type, ms, capped } however it ended (stop, the 10 minute cap, or the microphone ending).
// Rejects with the browser's error when the microphone cannot be opened.
export async function start({ onTick, maxMs = MAX_MS } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = pickType();
  let rec;
  try {
    rec = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
  } catch (err) {
    stream.getTracks().forEach((t) => t.stop());
    throw err;
  }
  const chunks = [];
  const t0 = Date.now();
  let capped = false;
  let tick = 0;
  let cap = 0;
  const done = new Promise((resolve) => {
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      clearInterval(tick);
      clearTimeout(cap);
      stream.getTracks().forEach((t) => t.stop());
      const mime = rec.mimeType || type || "audio/mp4";
      resolve({ blob: new Blob(chunks, { type: mime }), type: mime.split(";")[0], ms: Date.now() - t0, capped });
    };
    rec.onerror = () => { try { rec.stop(); } catch (err) { /* already stopped */ } };
  });
  rec.start(1000);
  if (onTick) tick = setInterval(() => onTick(Date.now() - t0), 250);
  cap = setTimeout(() => { capped = true; stop(); }, maxMs);
  function stop() {
    if (rec.state !== "inactive") rec.stop();
  }
  return { stop, done };
}
