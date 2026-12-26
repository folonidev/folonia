// Cloud mode is optional. Without public configuration F5 uses FastAPI unchanged.
const meta = (name) =>
  document.querySelector('meta[name="' + name + '"]')?.content || "";
const url = meta("supabase-url"), publishable = meta("supabase-key");
const pages = meta("deployment") === "pages";
export const enabled = Boolean(url && publishable);
export let account = null;
let auth, ticket, expires = 0, current;
const redirect = new URL("./", location.href).href;
const empty = () => ({ profile: {}, cards: {}, history: [] });
const strip = ({ profile, cards, history }) => ({ profile, cards, history });
export function remote() {
  return Boolean(account) || pages;
}

export async function initialize() {
  if (!enabled) return;
  const { GoTrueClient } = await import("./vendor/auth.js");
  auth = new GoTrueClient({
    url: url + "/auth/v1",
    headers: { apikey: publishable },
    flowType: "pkce",
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
    storageKey: "folonia-" + new URL(url).hostname + "-" + location.pathname,
  });
  const { error } = await auth.initialize();
  if (location.search || location.hash) {
    history.replaceState(null, "", redirect);
  }
  if (error) {
    throw Error(
      "Falha ao entrar. Confira o endereço de retorno do Google e tente novamente.",
    );
  }
  const { data } = await auth.getSession();
  account = data.session?.user ?? null;
  auth.onAuthStateChange((event, session) => {
    if (
      ["SIGNED_OUT", "SIGNED_IN"].includes(event) &&
      (session?.user?.id ?? null) !== (account?.id ?? null)
    ) location.replace(redirect);
  });
}
export async function login() {
  const { error } = await auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: redirect },
  });
  if (error) throw Error("Não foi possível abrir o login Google.");
}
export async function logout() {
  ticket = undefined;
  const { error } = await auth.signOut({ scope: "local" });
  if (error) throw Error("Não foi possível sair. Tente novamente.");
  location.replace(redirect);
}
async function call(action, body = {}, useTicket = false) {
  const headers = { "Content-Type": "application/json", apikey: publishable };
  if (account) {
    const { data: { session } } = await auth.getSession();
    if (session?.user.id !== account.id) {
      throw Error("Sessão expirada. Entre novamente.");
    }
    headers.Authorization = "Bearer " + session.access_token;
  }
  const r = await fetch(url + "/functions/v1/folonia", {
    method: "POST",
    headers,
    cache: "no-store",
    body: JSON.stringify({
      action,
      body,
      ticket: useTicket ? ticket : undefined,
    }),
  });
  const result = await r.json();
  if (!r.ok) {
    throw Error(
      result.detail || "Falha ao acessar a FolonIA. Confira sua conexão.",
    );
  }
  return result;
}

// Visitors on Pages keep only their learning data in IndexedDB.
function guest(change) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("folonia-" + location.pathname, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("visitor");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("visitor", change ? "readwrite" : "readonly");
      const store = tx.objectStore("visitor"), read = store.get("progress");
      let result, failure;
      read.onsuccess = () => {
        result = read.result || empty();
        if (change) {
          try {
            change(result);
            store.put(strip(result), "progress");
          } catch (e) {
            failure = e;
            tx.abort();
          }
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve(result);
      };
      tx.onabort = () => {
        db.close();
        reject(failure || tx.error);
      };
    };
  });
}
async function modify(change) {
  if (!account) return guest(change);
  for (let i = 0; i < 3; i++) {
    const { data, revision } = await call("read");
    change(data);
    const saved = await call("save", { data: strip(data), revision });
    if (!saved.conflict) return data;
  }
  throw Error("Alterações simultâneas. Atualize e tente de novo.");
}
export async function migrateGuest() {
  if (!account) return;
  const source = pages
    ? await guest()
    : await fetch("/api/data").then((r) => r.json());
  if (!source.profile?.name) {
    throw Error("Não há perfil de visitante neste dispositivo.");
  }
  await modify((data) => {
    if (
      data.profile.name || data.history.length || Object.keys(data.cards).length
    ) throw Error("A conta já tem progresso. Nada foi substituído.");
    Object.assign(data, strip(source));
  });
}
async function read() {
  if (expires <= Date.now()) ticket = undefined;
  const { data, suffix } = account
    ? await call("read")
    : { data: await guest() };
  return {
    ...data,
    key: ticket ? "Sessão" : suffix ? "Conta · ••••" + suffix : "",
    suffix,
  };
}
function context(data, lesson) {
  const reports = data.history.slice(0, 12).map((l) => l.report).filter(
    Boolean,
  );
  const counts = new Map();
  for (const report of reports) {
    for (const { category } of report.corrections) {
      counts.set(category, (counts.get(category) || 0) + 1);
    }
  }
  return {
    profile: data.profile,
    lesson,
    previous: reports.slice(0, 3).map(
      (r) => [r.summary.slice(0, 350), r.next_step.slice(0, 250)],
    ),
    errors: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5),
    due: Object.keys(data.cards).filter((w) =>
      data.cards[w].due <= Date.now() / 1000
    ).slice(0, 10),
  };
}
async function start(body, resume) {
  if (resume && !current) throw Error("Aula expirada.");
  const data = await read();
  const seconds = resume
    ? Math.floor((current.deadline - Date.now()) / 1000)
    : undefined;
  const info = await call("start", {
    context: context(data, body),
    voice: data.profile.voice,
    interview: body.mode === "Entrevista",
    seconds,
  }, true);
  if (!resume) {
    current = {
      ...body,
      id: crypto.randomUUID(),
      date: Date.now() / 1000,
      level: data.profile.level,
      deadline: Date.now() + info.seconds * 1000,
    };
  }
  return info;
}
function validQuiz(translation, q) {
  const choices = [translation, ...(q.distractors || [])];
  return q.example?.trim() && choices.length === 3 &&
    choices.every((c) => c.trim()) &&
    new Set(choices.map((c) => c.trim().toLowerCase())).size === 3;
}
async function finish({ turns }) {
  if (!current) return {};
  const { deadline, ...lesson } = current;
  current = null;
  if (!turns.length) return {};
  lesson.turns = turns;
  lesson.seconds = Math.max(
    0,
    Math.floor(Math.min(deadline, Date.now()) / 1000 - lesson.date),
  );
  await modify((d) => d.history.unshift(lesson));
  if (!turns.some((t) => t.role === "Você")) return {};
  try {
    const report = await call("review", lesson, true);
    await modify((d) => {
      const target = d.history.find((l) => l.id === lesson.id);
      if (!target) return;
      target.report = report;
      if (lesson.mode === "Avaliação" && report.estimate) {
        d.profile.level = report.estimate;
      }
      for (const w of report.vocabulary) {
        if (
          !Object.hasOwn(d.cards, w.english) && !(w.english in Object.prototype)
        ) {
          d.cards[w.english] = { translation: w.portuguese, due: 0, stage: 0 };
        }
        const card = Object.hasOwn(d.cards, w.english) && d.cards[w.english];
        if (
          card && card.translation === w.portuguese &&
          validQuiz(card.translation, w)
        ) {
          Object.assign(card, {
            example: w.example,
            distractors: w.distractors,
          });
        }
      }
    });
    return {};
  } catch (e) {
    return { warning: "Transcrição salva. Revisão indisponível. " + e.message };
  }
}
export async function request(path, body, method) {
  if (path === "data") {
    if (method !== "DELETE") return read();
    if (account) await call("erase");
    else await guest((d) => Object.assign(d, empty()));
    ticket = undefined;
    return;
  }
  if (path === "profile") {
    await modify((d) => d.profile = body);
    return;
  }
  if (path === "key") {
    if (method === "DELETE") {
      if (account && !ticket) await call("remove");
      ticket = undefined;
      return;
    }
    const result = await call("key", {
      key: body.key.trim(),
      save: !!body.save,
    });
    ticket = result.ticket;
    expires = result.expires || 0;
    return;
  }
  if (path.startsWith("start")) {
    return start(body, path.includes("resume=true"));
  }
  if (path === "finish") return finish(body);
  if (path === "prepare") {
    const card = (await read()).cards[body.word];
    const q = await call("quiz", {
      english: body.word,
      portuguese: card.translation,
    }, true);
    if (!validQuiz(card.translation, q)) {
      throw Error("Alternativas inválidas. Tente novamente.");
    }
    await modify((d) =>
      Object.assign(d.cards[body.word], {
        example: q.example,
        distractors: q.distractors,
      })
    );
    return;
  }
  if (path === "practice") {
    let result;
    await modify((d) => {
      const card = d.cards[body.word],
        correct = body.choice === card.translation;
      if (
        card.due > Date.now() / 1000 ||
        ![card.translation, ...card.distractors].includes(body.choice)
      ) throw Error("Questão desatualizada. Recarregue a página.");
      card.stage = correct ? Math.min(6, card.stage + 1) : 0;
      card.due = Date.now() / 1000 +
        [60, 86400, 259200, 604800, 1209600, 2592000, 5184000][card.stage];
      card.last = correct;
      card.attempts = (card.attempts || 0) + 1;
      result = { card, correct };
    });
    return result;
  }
  throw Error("Operação desconhecida.");
}
