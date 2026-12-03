// Starts a Google sign-in (design 2.1, steps 1 and 2). A random state and a PKCE code verifier are
// saved on this phone in zimpost-secrets/pending; only the S256 challenge goes to Google. The client
// id, redirect address and scopes come from our own server, so they are fixed in one place.
import * as sdb from "./secret-db.js";
import { api } from "./api.js";

const AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
export const PENDING_MS = 10 * 60 * 1000;

function b64url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomString(byteCount) {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return b64url(bytes);
}

export async function challengeFor(verifier) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(digest));
}

// Old attempts never linger: anything older than ten minutes is deleted before a new one starts.
async function sweep() {
  for (const p of await sdb.all("pending")) {
    if (!p.at || Date.now() - p.at > PENDING_MS) await sdb.del("pending", p.state);
  }
}

// test: true marks the iOS spike (slice 13b PR 1); the callback only reports where it landed.
export async function startGoogle({ test = false } = {}) {
  const cfg = await api("oauth", { op: "start", provider: "google" });
  if (!cfg || typeof cfg.client_id !== "string" || typeof cfg.redirect_uri !== "string" || typeof cfg.scope !== "string") {
    const err = new Error("not_set_up");
    err.code = "not_set_up";
    throw err;
  }
  await sweep();
  const state = randomString(32);
  const verifier = randomString(48); // 64 characters, inside PKCE's 43 to 128
  await sdb.put("pending", { state, verifier, provider: "google", at: Date.now(), test: Boolean(test) });
  const query = new URLSearchParams({
    client_id: cfg.client_id,
    redirect_uri: cfg.redirect_uri,
    response_type: "code",
    scope: cfg.scope,
    state,
    code_challenge: await challengeFor(verifier),
    code_challenge_method: "S256",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
  });
  location.assign(`${AUTHORIZE}?${query.toString()}`);
}
