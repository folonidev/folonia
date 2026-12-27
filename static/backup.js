// Only learning fields may enter guest storage, even for a hand-edited file.
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
const modes = [
  "Avaliação",
  "Conversa livre",
  "Aula guiada",
  "Simulação",
  "Entrevista",
  "Gramática",
  "Vocabulário",
  "Pronúncia",
];
function check(valid) {
  if (!valid) {
    throw Error(
      "Arquivo incompatível. Selecione o JSON exportado pela FolonIA.",
    );
  }
}
function object(value) {
  check(value && typeof value === "object" && !Array.isArray(value));
  return value;
}
function text(value, max = Infinity) {
  check(typeof value === "string" && value.length <= max);
  return value;
}
function list(items, parse) {
  check(Array.isArray(items));
  return items.map((item) => parse(item));
}
function number(value, max = Number.MAX_SAFE_INTEGER, integer = true) {
  check(
    Number.isFinite(value) && value >= 0 && value <= max &&
      (!integer || Number.isInteger(value)),
  );
  return value;
}
const timestamp = (value) => number(value, 253402300799, false);
function quiz(source) {
  if (source.example == null && source.distractors == null) return {};
  const example = text(source.example),
    distractors = list(source.distractors, (v) => text(v, 200));
  check(
    example.trim() && distractors.length === 2 &&
      distractors.every((v) => v.trim()),
  );
  return { example, distractors };
}
function card(raw) {
  const c = object(raw), translation = text(c.translation, 200);
  check(translation.trim());
  const result = {
    translation,
    stage: number(c.stage, 6),
    due: timestamp(c.due),
    ...quiz(c),
  };
  if (result.distractors) {
    check(
      new Set(
        [translation, ...result.distractors].map((s) => s.trim().toLowerCase()),
      ).size === 3,
    );
  }
  if ("attempts" in c) result.attempts = number(c.attempts);
  if ("last" in c) {
    check(typeof c.last === "boolean");
    result.last = c.last;
  }
  return result;
}
function report(raw) {
  const r = object(raw);
  check(r.estimate == null || levels.includes(r.estimate));
  return {
    summary: text(r.summary),
    next_step: text(r.next_step),
    estimate: r.estimate ?? null,
    exercises: list(r.exercises, text),
    vocabulary: list(r.vocabulary, (w) => {
      object(w);
      return {
        english: text(w.english),
        portuguese: text(w.portuguese),
        ...quiz(w),
      };
    }),
    corrections: list(r.corrections, (c) => {
      object(c);
      return {
        original: text(c.original),
        corrected: text(c.corrected),
        category: text(c.category),
        explanation: text(c.explanation),
      };
    }),
  };
}
function lesson(raw) {
  const l = object(raw);
  check(modes.includes(l.mode) && levels.includes(l.level));
  const result = {
    mode: l.mode,
    topic: text(l.topic, 180),
    level: l.level,
    date: timestamp(l.date),
    seconds: number(l.seconds),
    turns: list(l.turns, (t) => {
      object(t);
      check(text(t.role, 40).trim());
      return {
        role: t.role === "Você" ? "Você" : "FolonIA",
        text: text(t.text, 12000),
      };
    }),
  };
  check(result.turns.length <= 600);
  if (l.id != null) result.id = text(l.id);
  if (l.mode === "Entrevista") {
    check(
      result.topic.trim() &&
        ["RH", "Técnica", "Comportamental"].includes(l.focus),
    );
    result.focus = l.focus;
    result.details = text(l.details ?? "", 1500);
  }
  if (l.report != null) result.report = report(l.report);
  return result;
}
export function parseBackup(content) {
  let raw;
  try {
    raw = JSON.parse(content.replace(/^\uFEFF/, ""));
  } catch {
    throw Error("Não consegui ler o JSON. Confira se o arquivo está completo.");
  }
  object(raw);
  const p = object(raw.profile);
  if (!Object.keys(p).length) {
    throw Error(
      "O arquivo não contém um perfil salvo. Exporte os dados no navegador onde você estudou.",
    );
  }
  check(
    text(p.name, 50).trim() && levels.includes(p.level) &&
      ["Kore", "Aoede", "Puck", "Charon"].includes(p.voice) &&
      ["Após", "Durante"].includes(p.corrections),
  );
  const profile = {
    name: p.name,
    voice: p.voice,
    level: p.level,
    goal: text(p.goal, 300),
    corrections: p.corrections,
  };
  const cards = {};
  for (const [word, value] of Object.entries(object(raw.cards))) {
    check(
      word.trim() && word.length <= 200 &&
        !["__proto__", "constructor", "prototype"].includes(word),
    );
    cards[word] = card(value);
  }
  return { profile, cards, history: list(raw.history, lesson) };
}
