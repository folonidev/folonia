import resources from "./resources.json" with { type: "json" };

const env = (name: string) => Deno.env.get(name) ?? "";
const url = env("SUPABASE_URL");
const liveModel = env("LIVE_MODEL") || "gemini-live-1";
const reviewModel = env("REVIEW_MODEL") || "gemini-3.5-flash-lite";
const allowed = env("ALLOWED_ORIGINS").split(",").map((x) => x.trim()).filter(
  Boolean,
);
const encoder = new TextEncoder();
class Failure extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

// Supabase injects two JSON dictionaries. Never log their contents or parse errors.
function defaultKey(kind: "secret" | "publishable"): string {
  const name = kind === "secret"
    ? "SUPABASE_SECRET_KEYS"
    : "SUPABASE_PUBLISHABLE_KEYS";
  try {
    const key = JSON.parse(env(name))?.default;
    const prefix = "sb_" + kind + "_";
    if (
      typeof key === "string" && key.startsWith(prefix) &&
      key.length > prefix.length && !/\s/.test(key)
    ) {
      return key;
    }
  } catch {
    // A malformed dictionary must not expose its value in the response.
  }
  throw new Failure("Credenciais do Supabase indisponíveis.", 503);
}

async function userId(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization) return null;
  if (!/^Bearer [^ ]+$/i.test(authorization)) {
    throw new Failure("Sessão inválida.", 401);
  }
  const res = await fetch(url + "/auth/v1/user", {
    headers: { authorization, apikey: defaultKey("publishable") },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Failure("Entre novamente com o Google.", 401);
  const user = await res.json();
  if (
    !user.id || user.is_anonymous ||
    !user.app_metadata?.providers?.includes("google")
  ) throw new Failure("Use sua conta Google.", 403);
  return user.id as string;
}

function account(
  id: string | null,
  operation: string,
  payload: object = {},
) {
  if (!id) throw new Failure("Entre com o Google.", 401);
  return rpc("folonia_account", { account_id: id, operation, payload });
}

async function rpc(name: string, data: object) {
  const res = await fetch(url + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: defaultKey("secret"),
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Failure("Falha ao acessar a conta.", 502);
  return res.json();
}

async function budget(scope: string, capacity: number) {
  if (await rpc("folonia_allow", { scope_key: scope, capacity }) !== true) {
    console.warn("folonia.rate_limited");
    throw new Failure("Muitas solicitações. Tente em um minuto.", 429);
  }
}

// Do not persist identifiers, credentials or client-provided IP headers.
async function throttle(id: string | null, input: Input) {
  const action = input.action;
  if (!id && !["key", "start", "review", "quiz"].includes(String(action))) {
    throw new Failure("Entre com o Google.", 401);
  }
  const group = action === "key"
    ? "key"
    : ["start", "review", "quiz"].includes(String(action))
    ? "ai"
    : "data";
  if (!id) await budget("guests", 180);
  const subject = id ??
    (action === "key" && object(input.body) ? input.body.key : input.ticket);
  if (typeof subject !== "string" || subject.length > 1024) {
    throw new Failure("Credencial inválida.", 400);
  }
  const signer = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env("SESSION_KEY")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign(
    "HMAC",
    signer,
    encoder.encode(JSON.stringify(["limits", !!id, subject])),
  );
  await budget(
    group + ":" + btoa(String.fromCharCode(...new Uint8Array(digest))),
    group === "key" ? 6 : group === "ai" ? 20 : 90,
  );
}

async function readInput(req: Request) {
  const max = 6000000;
  const tooLarge = new Failure("Dados muito grandes. Exporte uma cópia.", 413);
  if (Number(req.headers.get("content-length")) > max) throw tooLarge;
  const reader = req.body?.getReader();
  if (!reader) throw new Failure("Dados inválidos.");
  let size = 0, raw = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw tooLarge;
    }
    raw += decoder.decode(value, { stream: true });
  }
  let input;
  try {
    input = JSON.parse(raw + decoder.decode());
  } catch {
    throw new Failure("JSON inválido.");
  }
  if (!object(input) || typeof input.action !== "string") {
    throw new Failure("Dados inválidos.");
  }
  const limit = input.action === "save"
    ? max
    : input.action === "review"
    ? 500000
    : 64000;
  if (size > limit) throw tooLarge;
  return input;
}

// A short-lived encrypted envelope avoids storing guest keys across edge isolates.
function sessionKey() {
  const bytes = Uint8Array.from(
    atob(env("SESSION_KEY")),
    (c) => c.charCodeAt(0),
  );
  if (bytes.length !== 32) {
    throw new Failure("Configure SESSION_KEY na função.", 503);
  }
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
async function seal(value: string, id: string | null) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const expires = Date.now() + 3600000;
  const plain = encoder.encode(JSON.stringify({ value, id, expires }));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await sessionKey(),
    plain,
  );
  return {
    ticket: btoa(String.fromCharCode(...iv, ...new Uint8Array(cipher))),
    expires,
  };
}
async function resolve(id: string | null, ticket?: string) {
  if (!ticket) return (await account(id, "resolve")).value;
  try {
    const blob = Uint8Array.from(atob(ticket), (c) => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: blob.slice(0, 12) },
      await sessionKey(),
      blob.slice(12),
    );
    const session = JSON.parse(new TextDecoder().decode(plain));
    if (session.id === id && session.expires > Date.now()) return session.value;
  } catch { /* return the same message for expired or invalid tickets */ }
  throw new Failure("Sessão expirada. Informe sua chave novamente.", 403);
}
async function google(key: string, path: string, body: object) {
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/" + path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    },
  );
  if (!response.ok) {
    throw new Failure(
      response.status === 429
        ? "Cota do Gemini atingida."
        : "Confira a chave, o modelo e as permissões do Gemini.",
      response.status === 429 ? 429 : 502,
    );
  }
  return response.json();
}

async function token(key: string, config: object, seconds: number) {
  const result = await google(key, "auth_tokens", {
    uses: 1,
    expireTime: new Date(Date.now() + seconds * 1000).toISOString(),
    bidiGenerateContentSetup: config,
  });
  if (!result.name) throw new Failure("Token indisponível.", 502);
  return result.name;
}
type Input = Record<string, unknown>;
function object(value: unknown): value is Input {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
async function dispatch(id: string | null, input: Input) {
  const { action, body } = input;
  if (action === "read" || action === "erase" || action === "remove") {
    return account(id, action);
  }
  if (!object(body)) throw new Failure("Dados inválidos.");
  if (action === "save") {
    const data = body.data;
    if (
      !object(data) || !object(data.profile) || !object(data.cards) ||
      !Array.isArray(data.history) || typeof body.revision !== "string"
    ) throw new Failure("Progresso inválido.");
    return account(id, "save", {
      revision: body.revision,
      data: { profile: data.profile, cards: data.cards, history: data.history },
    });
  }
  const model = "models/" + liveModel;
  if (action === "key") {
    if (
      typeof body.key !== "string" || !/^[-a-zA-Z0-9_.]{10,256}$/.test(body.key)
    ) throw new Failure("Chave inválida.");
    if (body.save && !id) throw new Failure("Entre com o Google.", 401);
    await token(body.key, { model }, 120);
    if (body.save) return account(id, "store", { value: body.key });
    return seal(body.key, id);
  }
  if (!["start", "review", "quiz"].includes(String(action))) {
    throw new Failure("Operação inválida.");
  }
  const key = await resolve(
    id,
    typeof input.ticket === "string" ? input.ticket : undefined,
  );
  if (!key) throw new Failure("Configure sua chave Gemini.", 403);
  const { prompts, quizSchema, reportSchema } = resources;
  if (action === "start") {
    if (!["Kore", "Aoede", "Puck", "Charon"].includes(String(body.voice))) {
      throw new Failure("Voz inválida.");
    }
    const seconds = Math.min(
      1800,
      Math.max(60, Number(env("MINUTES") || 20) * 60),
      Number(body.seconds ?? 1800),
    );
    if (!Number.isInteger(seconds) || seconds < 10) {
      throw new Failure("Tempo encerrado.");
    }
    const prompt = (body.interview ? prompts.interview : prompts.live) +
      JSON.stringify(body.context ?? {}).slice(0, 10000);
    const setup = {
      model,
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: body.voice } },
        },
      },
      systemInstruction: { parts: [{ text: prompt }] },
      inputAudioTranscription: {},
      outputAudioTranscription: {},
    };
    return { model, seconds, token: await token(key, setup, seconds) };
  }
  const quiz = action === "quiz";
  const schema = quiz ? quizSchema : reportSchema;
  const text = JSON.stringify(body).slice(0, 30000) + "\n" +
    (body.mode === "Entrevista" ? prompts.interview_review : "") +
    prompts.quiz + (quiz ? "" : prompts.review) + JSON.stringify(schema);
  const result = await google(
    key,
    "models/" + reviewModel + ":generateContent",
    {
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: schema,
      },
    },
  );
  return JSON.parse(result.candidates[0].content.parts.at(-1).text);
}
export async function handler(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  if (!allowed.includes(origin)) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Cache-Control": "no-store",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers });
  try {
    if (
      req.method !== "POST" ||
      !req.headers.get("content-type")?.startsWith("application/json")
    ) throw new Failure("Requisição inválida.", 405);
    if (!url || !env("SESSION_KEY")) {
      throw new Failure("Backend sem configuração completa.", 503);
    }
    const input = await readInput(req);
    const id = await userId(req);
    await throttle(id, input);
    const result = await dispatch(id, input);
    return Response.json(result, { headers });
  } catch (e) {
    const err = e instanceof Failure
      ? e
      : new Failure("Falha ao processar a solicitação.", 502);
    if (err.status >= 500) console.error("folonia.backend_error", err.status);
    if (err.status === 429) Object.assign(headers, { "Retry-After": "60" });
    return Response.json({ detail: err.message }, {
      headers,
      status: err.status,
    });
  }
}
