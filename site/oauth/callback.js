// The sign-in return page (design 2.2). Google sends the phone here with a one-time code and the
// state in the address. First thing: copy them and remove them from the address bar, so they never
// sit in history or a screenshot. Nothing here is logged, stored or sent anywhere in slice 13b PR 1:
// this is the iOS spike, which only reports whether the return landed inside the Home Screen app
// and found the sign-in it started. The code is dropped unused. PR 2 adds the exchange.
// (The import loads first; the two lines after it are the first code that runs.)
import * as sdb from "../js/lib/secret-db.js";

const params = new URLSearchParams(location.search);
history.replaceState(null, "", location.pathname);

const STATE_RE = /^[A-Za-z0-9_-]{43}$/;
const ERROR_RE = /^[a-z_]{1,40}$/;
const PENDING_MS = 10 * 60 * 1000;

const $ = (sel) => document.querySelector(sel);
const set = (name, text) => { $(`[data-out="${name}"]`).textContent = text; };

function insideApp() {
  try {
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
  } catch (err) { /* no matchMedia */ }
  return navigator.standalone === true;
}

async function takePending(state) {
  if (!STATE_RE.test(state)) return null;
  try {
    const p = await sdb.get("pending", state);
    if (p) await sdb.del("pending", state);
    return p && p.at && Date.now() - p.at <= PENDING_MS ? p : null;
  } catch (err) {
    return null;
  }
}

async function main() {
  const state = params.get("state") || "";
  const hasCode = Boolean(params.get("code"));
  const error = params.get("error") || "";
  params.delete("code"); // dropped unused (spike)
  const app = insideApp();
  const pending = await takePending(state);
  set("app", app ? "Yes" : "No");
  set("pending", pending ? "Yes" : "No");
  set("answer", hasCode ? "Yes, with a sign-in code" : error ? `No (${ERROR_RE.test(error) ? error : "error"})` : "No");
  $("[data-line=wait]").hidden = true;
  $("[data-result]").hidden = false;
  $("[data-line=safari]").hidden = app;
  $("[data-line=test]").hidden = false;
}

main();
