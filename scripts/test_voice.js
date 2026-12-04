// Runs with: jsc -m scripts/test_voice.js. Pure helpers only; recording itself is proven in a browser.
import { pickType, fmtMs, friendlyError, MAX_MS } from "../site/js/lib/recorder.js";
import * as nd from "../site/js/lib/note-doc.js";

const mr = (ok) => ({ isTypeSupported: (t) => ok.includes(t) });
const clip = { id: "cl-1", type: "audio/mp4", ms: 5000, created: 1, blob: "b" };
let d = nd.emptyDoc();
d = nd.addClip(d, "nt-a", clip, 10);
const afterText = nd.save(d, "nt-a", "hello", 1, 20);
const withClip2 = nd.addClip(afterText, "nt-a", { ...clip, id: "cl-2" }, 30);
const checks = [
  ["iPhone type is mp4", pickType(mr(["audio/mp4"])) === "audio/mp4"],
  ["mp4 preferred over webm", pickType(mr(["audio/webm", "audio/mp4"])) === "audio/mp4"],
  ["webm when no mp4", pickType(mr(["audio/webm;codecs=opus"])) === "audio/webm;codecs=opus"],
  ["nothing supported gives the browser default", pickType(mr([])) === ""],
  ["no isTypeSupported gives the browser default", pickType({}) === ""],
  ["no MediaRecorder gives null", pickType(null) === null],
  ["cap is 10 minutes", MAX_MS === 600000],
  ["fmtMs", fmtMs(0) === "0:00" && fmtMs(65000) === "1:05" && fmtMs(600000) === "10:00" && fmtMs(-5) === "0:00"],
  ["errors are explained", friendlyError({ name: "NotAllowedError" }).includes("blocked") && friendlyError(null).includes("could not start")],
  ["addClip creates the note", nd.find(d, "nt-a").audio.length === 1 && nd.find(d, "nt-a").text === ""],
  ["a note with only audio is not empty", !nd.isEmpty(nd.find(d, "nt-a"))],
  ["an empty note is empty", nd.isEmpty(null) && nd.isEmpty({ text: " ", audio: [] })],
  ["saving text keeps the recording", nd.clips(nd.find(afterText, "nt-a")).length === 1],
  ["second clip is added", nd.clips(nd.find(withClip2, "nt-a")).length === 2],
  ["removeClip removes one", nd.clips(nd.find(nd.removeClip(withClip2, "nt-a", "cl-1"), "nt-a")).length === 1],
  ["export says audio stays on the phone", nd.toMarkdown(withClip2, 1).includes("2 voice notes stay on the phone")],
];
let failed = 0;
for (const [label, pass] of checks) { if (!pass) failed++; print(pass ? "ok  " : "FAIL", label); }
if (failed) throw new Error(`${failed} failed`);
