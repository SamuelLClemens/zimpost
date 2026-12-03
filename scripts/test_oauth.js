// Runs with: jsc -m scripts/test_oauth.js (macOS, no Node). Exercises functions/api/oauth.js with
// minimal stand-ins for Request and Response. The client values here are fakes, not real ones.
// The PKCE helpers in site/js/lib/oauth-start.js need WebCrypto, so they are checked in Chrome
// against the RFC 7636 appendix B example instead.
import { onRequest, REDIRECT_URI } from "../functions/api/oauth.js";

globalThis.Response = class { constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; } };
if (typeof TextEncoder === "undefined") {
  globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
}
const ready = { APP_KEY: "k-test", GOOGLE_CLIENT_ID: "fake-id.example", GOOGLE_CLIENT_SECRET: "fake-secret" };
const bare = { APP_KEY: "k-test" };
const req = (method, key, body) => ({ method, headers: { get: (n) => (n === "x-app-key" ? key : null) }, text: async () => (typeof body === "string" ? body : JSON.stringify(body || {})) });
let failed = 0;
function check(label, pass, detail) {
  if (!pass) failed++;
  print(pass ? "ok  " : "FAIL", label, detail || "");
}
async function call(env, request) {
  const res = await onRequest({ request, env });
  return { status: res.status, data: JSON.parse(res.body) };
}

let r = await call(ready, req("GET", "k-test", { op: "status" }));
check("GET is refused", r.status === 405);
r = await call(ready, req("POST", "", { op: "status" }));
check("no key is 401", r.status === 401);
r = await call(ready, req("POST", "nope", { op: "start", provider: "google" }));
check("wrong key is 401 and gives no client id", r.status === 401 && !("client_id" in r.data));
r = await call(bare, req("POST", "k-test", { op: "status" }));
check("status without the Google client is false", r.status === 200 && r.data.google === false);
r = await call({ ...bare, GOOGLE_CLIENT_ID: "fake-id.example" }, req("POST", "k-test", { op: "status" }));
check("status with an id but no secret is false", r.data.google === false);
r = await call(ready, req("POST", "k-test", { op: "status" }));
check("status with both is true, and only that", r.data.google === true && Object.keys(r.data).length === 1);
r = await call(bare, req("POST", "k-test", { op: "start", provider: "google" }));
check("start without the client is 503 not_set_up", r.status === 503 && r.data.error === "not_set_up");
r = await call(ready, req("POST", "k-test", { op: "start", provider: "microsoft" }));
check("start for another provider is 400", r.status === 400);
r = await call(ready, req("POST", "k-test", { op: "start", provider: "google", redirect_uri: "https://evil.example.com/" }));
check("start ignores a redirect sent by the phone", r.status === 200 && r.data.redirect_uri === REDIRECT_URI);
check("start never returns the client secret", !JSON.stringify(r.data).includes("fake-secret"));
check("start scope is events plus calendar list read only", r.data.scope.split(" ").length === 2 && r.data.scope.includes("calendar.events") && r.data.scope.includes("calendarlist.readonly"));
r = await call(ready, req("POST", "k-test", { op: "exchange" }));
check("unknown op is 400 (exchange comes in PR 2)", r.status === 400);

if (failed) throw new Error(`${failed} failed`);
