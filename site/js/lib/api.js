// ctx.api(): the one way the app talks to its own server. POST only, the app key in a header,
// personal values (calendar links) in the JSON body, never in a URL. Errors carry a short code.
import * as secrets from "./secrets.js";

// The only routes asked with no saved key (WX-OPEN). The key header is then left out altogether.
const OPEN = ["weather"];

function fail(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

export async function api(name, body) {
  await secrets.ready();
  const key = secrets.appKey();
  if (!key && !OPEN.includes(name)) throw fail("no_key");
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw fail("offline");
  let res;
  try {
    res = await fetch(`/api/${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(key ? { "x-app-key": key } : {}) },
      body: JSON.stringify(body || {}),
      cache: "no-store",
    });
  } catch (err) {
    throw fail("offline");
  }
  let data = null;
  try { data = await res.json(); } catch (err) { data = null; }
  if (res.status === 401) throw fail("unauthorized");
  if (!res.ok) throw fail(data && typeof data.error === "string" ? data.error : "server");
  return data;
}
