// First gate for every /api/* function: POST only, a matching X-App-Key, a small JSON body.
// Failures return a bare status with no detail and never echo the request.
const MAX_BODY = 8 * 1024;

function reply(status) {
  return new Response(JSON.stringify({ error: status === 401 ? "unauthorized" : status === 405 ? "method" : "bad_request" }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", allow: "POST" },
  });
}

// Compares two strings in time that does not depend on where they differ.
function same(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

// Returns { body } when the request may proceed, or { response } to send back at once.
export async function guard(request, env) {
  if (request.method !== "POST") return { response: reply(405) };
  const key = request.headers.get("x-app-key") || "";
  if (!env || !env.APP_KEY || !key || !same(key, env.APP_KEY)) return { response: reply(401) };
  // A declared length over the cap is refused before the body is read; the real size is checked in bytes.
  if (Number(request.headers.get("content-length")) > MAX_BODY) return { response: reply(400) };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) return { response: reply(400) };
  try {
    const body = JSON.parse(text);
    if (typeof body !== "object" || body === null || Array.isArray(body)) return { response: reply(400) };
    return { body };
  } catch (err) {
    return { response: reply(400) };
  }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}
