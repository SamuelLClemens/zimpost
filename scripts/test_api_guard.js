// Runs with: jsc -m scripts/test_api_guard.js. The first gate (functions/_lib/guard.js) and the outside
// fetch helper (functions/_lib/upstream.js), on a mock environment. No real request, no real key.
import { env, KEY, eq, call, req, mockFetch, calls, upstream, redirect, finish } from "./test_api_env.js";
import { guard } from "../functions/_lib/guard.js";
import { fetchText, MAX_BYTES } from "../functions/_lib/upstream.js";

const g = async (request, e = env) => { const r = await guard(request, e); return r.response ? { status: r.response.status, error: JSON.parse(r.response.body).error } : { body: r.body }; };

// guard: method, key, size, shape
eq("GET is 405", (await g(req("GET", KEY))).status, 405);
eq("PUT is 405", (await g(req("PUT", KEY))).status, 405);
eq("no key header is 401", (await g(req("POST", ""))).status, 401);
eq("wrong key is 401", (await g(req("POST", "wrong"))).status, 401);
eq("a prefix of the key is 401", (await g(req("POST", KEY.slice(0, -1)))).status, 401);
eq("the key plus one character is 401", (await g(req("POST", KEY + "x"))).status, 401);
eq("a server with no APP_KEY refuses everything", (await g(req("POST", KEY), {})).status, 401);
eq("a server with an empty APP_KEY refuses an empty key", (await g(req("POST", ""), { APP_KEY: "" })).status, 401);
eq("no env at all is 401, not a crash", (await g(req("POST", KEY), null)).status, 401);
eq("401 carries no detail beyond a code", (await g(req("POST", "wrong"))).error, "unauthorized");
eq("declared length over 8 KB is 400 before reading", (await g(req("POST", KEY, "{}", { "content-length": "9000" }))).status, 400);
eq("a real body over 8 KB is 400 even with no length", (await g(req("POST", KEY, JSON.stringify({ a: "x".repeat(8300) })))).status, 400);
eq("a body just under 8 KB passes", (await g(req("POST", KEY, JSON.stringify({ a: "x".repeat(8000) })))).body.a.length, 8000);
eq("bad JSON is 400", (await g(req("POST", KEY, "{nope"))).status, 400);
eq("an array body is 400", (await g(req("POST", KEY, "[1]"))).status, 400);
eq("null is 400", (await g(req("POST", KEY, "null"))).status, 400);
eq("a string body is 400", (await g(req("POST", KEY, '"x"'))).status, 400);
eq("an object passes", (await g(req("POST", KEY, '{"a":1}'))).body, { a: 1 });
eq("the error body never echoes the request", (await g(req("POST", KEY, "{secret-value"))).error, "bad_request");

// upstream: https only, host check on every hop, size cap, hop limit
const any = () => true;
const only = (h) => (u) => u.hostname === h;
mockFetch(() => upstream("hello"));
eq("plain http is refused, nothing fetched", [await fetchText("http://a.example/x", any), calls.length], [{ error: "not_allowed" }, 0]);
eq("a custom port is refused", (await fetchText("https://a.example:8443/x", any)).error, "not_allowed");
eq("credentials in the address are refused", (await fetchText("https://u:p@a.example/x", any)).error, "not_allowed");
eq("not a url is refused", (await fetchText("nonsense", any)).error, "not_allowed");
eq("a host off the list is refused, nothing fetched", [(await fetchText("https://evil.example/x", only("a.example"))).error, calls.length], ["not_allowed", 0]);
eq("an allowed host is fetched", (await fetchText("https://a.example/x", only("a.example"))).text, "hello");
mockFetch((u) => (u.includes("a.example") ? redirect("https://evil.example/y") : upstream("secret")));
eq("a redirect to another host is refused", [(await fetchText("https://a.example/x", only("a.example"))).error, calls.length], ["not_allowed", 1]);
mockFetch((u) => (u.includes("a.example") ? redirect("http://a.example/y") : upstream("x")));
eq("a redirect down to http is refused", (await fetchText("https://a.example/x", only("a.example"))).error, "not_allowed");
mockFetch((u) => (u.includes("/x") ? redirect("/z") : upstream("landed")));
eq("a relative redirect on the same host is followed", (await fetchText("https://a.example/x", only("a.example"))).text, "landed");
mockFetch(() => redirect("https://a.example/loop"));
eq("a redirect loop stops after three hops", [(await fetchText("https://a.example/x", only("a.example"))).error, calls.length], ["fetch_failed", 4]);
mockFetch(() => upstream("", 302));
eq("a redirect with no location is fetch_failed", (await fetchText("https://a.example/x", only("a.example"))).error, "fetch_failed");
mockFetch(() => upstream("x".repeat(100), 200, {}, 10));
eq("a body over the cap is too_big", (await fetchText("https://a.example/x", any, { max: 50 })).error, "too_big");
eq("a body at the cap passes", (await fetchText("https://a.example/x", any, { max: 100 })).text.length, 100);
eq("the default cap is 1 MiB", MAX_BYTES, 1048576);
mockFetch(() => { throw new Error("network down"); });
eq("a thrown fetch is fetch_failed", (await fetchText("https://a.example/x", any)).error, "fetch_failed");
mockFetch(() => upstream("{}", 500));
eq("a 500 comes back as a status, not a throw", (await fetchText("https://a.example/x", any)).status, 500);
mockFetch(() => upstream("ok"));
await fetchText("https://a.example/x", any, { accept: "application/json" });
eq("the User-Agent is generic and names no person", calls[0].init.headers["user-agent"], "ZimpostReader/1.0");
eq("a request is made with redirect manual", calls[0].init.redirect, "manual");
finish("guard and upstream");
