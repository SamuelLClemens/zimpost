// POST /api/oauth: the server half of "Connect" sign-in (design 2.1 and 2.4). Slice 13b PR 1 has
// only two ops, both behind the app key:
//   status -> { google: true|false }  whether the Google client is configured (never a value)
//   start  -> { client_id, redirect_uri, scope }  public values the phone needs to build the
//             Google sign-in address; the redirect address and scopes are fixed here, not by the phone
// The client secret is never returned. PR 2 adds exchange, refresh and revoke. Nothing here is
// logged: no console call, no request echo, errors are short codes.
import { guard, json } from "../_lib/guard.js";

export const REDIRECT_URI = "https://zimpost.com/oauth/";
export const GOOGLE_SCOPE = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
].join(" ");

function googleReady(env) {
  return Boolean(env && typeof env.GOOGLE_CLIENT_ID === "string" && env.GOOGLE_CLIENT_ID
    && typeof env.GOOGLE_CLIENT_SECRET === "string" && env.GOOGLE_CLIENT_SECRET);
}

export async function onRequest({ request, env }) {
  const gate = await guard(request, env);
  if (gate.response) return gate.response;
  const { op, provider } = gate.body;
  if (op === "status") return json({ google: googleReady(env) });
  if (op === "start") {
    if (provider !== "google") return json({ error: "bad_request" }, 400);
    if (!googleReady(env)) return json({ error: "not_set_up" }, 503);
    return json({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: REDIRECT_URI, scope: GOOGLE_SCOPE });
  }
  return json({ error: "bad_request" }, 400);
}
