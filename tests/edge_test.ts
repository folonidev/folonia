const origin = "https://example.github.io";
Deno.env.set("ALLOWED_ORIGINS", origin);
Deno.env.set("SUPABASE_URL", "https://example.supabase.co");
const secretKeys = JSON.stringify({ default: "sb_secret_test" });
Deno.env.set("SUPABASE_SECRET_KEYS", secretKeys);
Deno.env.set(
  "SUPABASE_PUBLISHABLE_KEYS",
  JSON.stringify({ default: "sb_publishable_test" }),
);
Deno.env.set("SESSION_KEY", btoa("a".repeat(32)));
const { handler } = await import("../supabase/functions/folonia/handler.ts");
function assert(ok: unknown) {
  if (!ok) throw new Error("Expectation failed");
}
function call(
  action: string,
  session = "",
  body = {},
  ticket?: string,
  source = origin,
) {
  const headers = new Headers({
    origin: source,
    "content-type": "application/json",
  });
  if (session) headers.set("Authorization", "Bearer " + session);
  return handler(
    new Request(origin, {
      method: "POST",
      headers,
      body: JSON.stringify({ action, body, ticket }),
    }),
  );
}
Deno.test("User binding, guest isolation, key validation and replacement", async () => {
  const saved = new Map<string, string>();
  const original = globalThis.fetch;
  // deno-lint-ignore require-await
  globalThis.fetch = async (target, options) => {
    const path = String(target);
    const headers = new Headers(options?.headers);
    if (path.endsWith("/folonia_allow")) {
      assert(
        headers.get("apikey") === "sb_secret_test" &&
          !headers.has("Authorization"),
      );
      assert(!String(options?.body).includes("example_key"));
      return Response.json(true);
    }
    if (path.endsWith("/user")) {
      assert(headers.get("apikey") === "sb_publishable_test");
      const id = headers.get("Authorization")?.split(" ")[1];
      if (id !== "one" && id !== "two") {
        return new Response(null, { status: 401 });
      }
      return Response.json({ id, app_metadata: { providers: ["google"] } });
    }
    if (path.endsWith("/auth_tokens")) {
      assert(!headers.has("apikey") && !headers.has("Authorization"));
      const key = headers.get("x-goog-api-key");
      if (!key || key.startsWith("invalid")) {
        return new Response(null, { status: 403 });
      }
      return Response.json({ name: "temporary" });
    }
    assert(path.endsWith("/folonia_account"));
    assert(
      headers.get("apikey") === "sb_secret_test" &&
        !headers.has("Authorization"),
    );
    const { operation, account_id: id, payload } = JSON.parse(
      String(options?.body),
    );
    if (operation === "store") saved.set(id, payload.value);
    if (operation === "remove") saved.delete(id);
    if (operation === "resolve") return Response.json({ value: saved.get(id) });
    return Response.json({ suffix: saved.get(id)?.slice(-4) });
  };
  try {
    const key = "example_key_1234";
    assert((await call("read")).status === 401);
    assert((await call("read", "fake")).status === 401);
    assert(
      (await call("read", "one", {}, undefined, "https://other.test"))
        .status === 403,
    );
    assert((await call("key", "", { key, save: true })).status === 401);
    assert(
      (await call("key", "one", { key, save: true, account_id: "two" })).ok,
    );
    assert(saved.get("one") === key && !saved.has("two"));
    assert(
      !(await call("key", "one", { key: "invalid_new_key", save: true })).ok,
    );
    assert(saved.get("one") === key);
    const res = await call("read", "one");
    assert((await res.text()) === '{"suffix":"1234"}');
    assert(!(await call("resolve", "one")).ok);
    assert(
      (await call("key", "one", { key: "AQ.example_key_7890", save: true })).ok,
    );
    assert(saved.get("one") === "AQ.example_key_7890");
    const guest = await (await call("key", "", { key, save: false })).json();
    assert(guest.ticket && !JSON.stringify(guest).includes(key));
    assert((await call("start", "", { voice: "Kore" }, guest.ticket)).ok);
    assert(!(await call("start", "two", { voice: "Kore" }, guest.ticket)).ok);
    assert((await call("remove", "one")).ok && !saved.size);
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test("Oversized requests rejected before RPC and exhausted budgets stop Gemini calls", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (target) => {
    calls++;
    assert(String(target).endsWith("/folonia_allow"));
    return Promise.resolve(Response.json(false));
  };
  try {
    assert((await call("key", "", { key: "á".repeat(33000) })).status === 413);
    assert(calls === 0);
    const denied = await call("key", "", { key: "example_key_1234" });
    assert(denied.status === 429 && denied.headers.get("Retry-After") === "60");
    assert(Number(calls) === 1);
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test("Missing or invalid default key fails closed before any outgoing request", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => {
    calls++;
    return Promise.resolve(Response.json(true));
  };
  try {
    for (
      const value of [
        "",
        "{invalid",
        '{"other":"sb_secret_test"}',
        '{"default":"sb_publishable_test"}',
      ]
    ) {
      Deno.env.set("SUPABASE_SECRET_KEYS", value);
      const res = await call("key", "", { key: "example_key_1234" });
      assert(res.status === 503);
      assert(
        (await res.json()).detail === "Credenciais do Supabase indisponíveis.",
      );
    }
    assert(calls === 0);
  } finally {
    Deno.env.set("SUPABASE_SECRET_KEYS", secretKeys);
    globalThis.fetch = original;
  }
});
