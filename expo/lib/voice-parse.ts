// Turns a spoken sentence ("gasté 40 dólares en supermercado") into the pieces the entry form needs.
// The same rules as the web app (src/lib/voice-parse.ts): keep the two in step. Pure functions.

export type VoiceLang = "es" | "en";
export type VoiceCategory = { name: string; labels: string[]; type?: "expense" | "income" };
export type ParsedVoice = {
  amount: number | null;
  type: "expense" | "income";
  category: string | null;
  description: string;
};

type Token = { raw: string; norm: string; symbol: boolean };

function strip(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const SMALL: Record<string, number> = {
  // Spanish
  cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8,
  nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
  dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
  veintiuno: 21, veintiun: 21, veintiuna: 21, veintidos: 22, veintitres: 23,
  veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28,
  veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70,
  ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300,
  cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700,
  ochocientos: 800, novecientos: 900,
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
  forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const MULT: Record<string, number> = {
  hundred: 100, mil: 1000, thousand: 1000, grand: 1000, k: 1000,
  millon: 1_000_000, millones: 1_000_000, million: 1_000_000,
};
const ARTICLES = new Set(["un", "una", "a", "an"]);
const CONNECTORS = new Set(["y", "and"]);
const CURRENCY = new Set([
  "dolar", "dolares", "peso", "pesos", "euro", "euros", "dollar", "dollars",
  "buck", "bucks", "usd",
]);
const CENTS = new Set(["centavo", "centavos", "centimos", "cent", "cents"]);

const INCOME_WORDS = new Set([
  "recibi", "recibido", "cobre", "cobrado", "gane", "ganado", "ingreso", "ingrese",
  "depositaron", "pagaron", "salario", "sueldo",
  "received", "receive", "earned", "earn", "income", "salary", "paycheck", "deposited",
]);
const EXPENSE_WORDS = new Set([
  "gaste", "gasto", "gastado", "pague", "pago", "pagado", "compre", "compra", "comprado",
  "spent", "spend", "paid", "pay", "bought", "buy", "purchased", "cost",
]);
const INCOME_PHRASES = /\b(got paid|was paid|me pagaron|me depositaron)\b/;

const STOPWORDS = new Set([
  "en", "de", "del", "por", "para", "el", "la", "los", "las", "un", "una", "unos",
  "unas", "yo", "me", "mi", "a", "al", "y", "con", "hoy", "que", "he",
  "on", "for", "the", "an", "of", "at", "in", "i", "my", "to", "and", "with",
  "today", "got", "was", "have", "just", "from",
]);

// Everyday words that point to one of the app's default categories.
const SYNONYMS: Record<string, { all: string[]; es?: string[]; en?: string[] }> = {
  Salario: { all: ["salario", "sueldo", "salary", "paycheck", "wages"] },
  Regalos: { all: ["regalo", "gift"] },
  Inversiones: { all: ["inversion", "dividendos", "investment", "dividends"] },
  "Alimentación": {
    all: ["supermercado", "mercado", "super", "comida", "alimentos", "despensa", "viveres",
      "groceries", "grocery", "supermarket", "food"],
  },
  Restaurantes: {
    all: ["restaurante", "almuerzo", "cena", "desayuno", "cafe", "pizza", "restaurant",
      "lunch", "dinner", "breakfast", "coffee", "takeout"],
  },
  Transporte: {
    all: ["gasolina", "combustible", "uber", "taxi", "bus", "autobus", "metro", "pasaje",
      "peaje", "estacionamiento", "parqueo", "fuel", "gasoline", "parking", "toll",
      "train", "subway"],
    en: ["gas"],
  },
  Vivienda: { all: ["renta", "alquiler", "hipoteca", "casa", "rent", "mortgage"] },
  Servicios: {
    all: ["luz", "electricidad", "agua", "internet", "telefono", "celular", "cable",
      "electricity", "water", "phone", "utilities"],
    es: ["gas"],
  },
  Salud: {
    all: ["medico", "doctor", "farmacia", "medicina", "hospital", "dentista", "pharmacy",
      "medicine", "dentist"],
  },
  Compras: { all: ["ropa", "zapatos", "tienda", "amazon", "clothes", "shoes", "shopping"] },
  Ocio: {
    all: ["cine", "netflix", "spotify", "juego", "concierto", "entretenimiento", "movie",
      "game", "concert"],
  },
  Viajes: { all: ["viaje", "vuelo", "hotel", "vacaciones", "trip", "flight", "travel", "vacation"] },
  Ahorros: { all: ["ahorro", "savings"] },
  Deudas: { all: ["deuda", "prestamo", "tarjeta", "loan", "credit card", "debt"] },
  "Inversiones gasto": { all: ["inversion", "inversiones", "acciones", "investment", "stocks"] },
  Seguros: { all: ["seguro", "insurance"] },
};

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const piece of text.split(/\s+/)) {
    if (!piece) continue;
    // "twenty-five" -> two tokens; leave numbers such as 1-2 alone.
    const parts = /^[^\d]+-[^\d]+$/.test(piece) ? piece.split("-") : [piece];
    for (const part of parts) {
      const raw = part.replace(/^[^\p{L}\p{N}$€]+|[^\p{L}\p{N}$€]+$/gu, "");
      if (!raw) continue;
      const symbol = /[$€]/.test(raw);
      const norm = strip(raw).replace(/^us\$/, "").replace(/[$€]/g, "");
      if (!norm) continue;
      out.push({ raw, norm, symbol });
    }
  }
  return out;
}

function parseNumeric(s: string, lang: VoiceLang): number | null {
  const kMatch = /^(\d+(?:[.,]\d+)?)k$/.exec(s);
  if (kMatch?.[1]) {
    const base = parseNumeric(kMatch[1], lang);
    return base === null ? null : base * 1000;
  }
  if (!/^\d[\d.,]*$/.test(s)) return null;
  let v = s.replace(/[.,]+$/, "");
  const hasDot = v.includes(".");
  const hasComma = v.includes(",");
  if (hasDot && hasComma) {
    const decimal = v.lastIndexOf(".") > v.lastIndexOf(",") ? "." : ",";
    const thousands = decimal === "." ? "," : ".";
    v = v.split(thousands).join("").replace(decimal, ".");
  } else if (hasComma) {
    v = /^\d{1,3}(,\d{3})+$/.test(v) ? v.split(",").join("") : v.replace(",", ".");
  } else if (hasDot && lang === "es" && /^\d{1,3}(\.\d{3})+$/.test(v)) {
    v = v.split(".").join("");
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

type Run = { start: number; end: number; value: number; hasDigit: boolean; currency: boolean };

function smallValue(tok: Token | undefined): number | null {
  if (!tok) return null;
  const key = tok.norm.replace(/cientas$/, "cientos");
  const v = SMALL[key];
  return v === undefined ? null : v;
}

function findRuns(tokens: Token[], lang: VoiceLang): Run[] {
  const runs: Run[] = [];
  let i = 0;
  while (i < tokens.length) {
    let total = 0;
    let current = 0;
    let hasDigit = false;
    let symbol = false;
    let started = false;
    let lastWasMult = false;
    let j = i;
    while (j < tokens.length) {
      const tok = tokens[j];
      if (!tok) break;
      const next = tokens[j + 1];
      const digit = parseNumeric(tok.norm, lang);
      const small = smallValue(tok);
      const mult = MULT[tok.norm];
      if (digit !== null) {
        if (started && !lastWasMult) break;
        current += digit;
        hasDigit = true;
        lastWasMult = false;
      } else if (small !== null) {
        current += small;
        lastWasMult = false;
      } else if (mult !== undefined && (started || tok.norm !== "k")) {
        if (mult === 100) current = (current || 1) * 100;
        else {
          total += (current || 1) * mult;
          current = 0;
        }
        lastWasMult = true;
      } else if (
        ARTICLES.has(tok.norm) &&
        !started &&
        next &&
        (MULT[next.norm] !== undefined || CURRENCY.has(next.norm))
      ) {
        current += 1;
        lastWasMult = false;
      } else if (started && CONNECTORS.has(tok.norm) && smallValue(next) !== null) {
        j++;
        continue;
      } else {
        break;
      }
      if (tok.symbol) symbol = true;
      started = true;
      j++;
    }
    if (started) {
      const after = tokens[j];
      runs.push({
        start: i,
        end: j,
        value: total + current,
        hasDigit,
        currency: symbol || (after !== undefined && CURRENCY.has(after.norm)),
      });
      i = j;
    } else {
      i++;
    }
  }
  return runs;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchCategory(text: string, categories: VoiceCategory[], lang: VoiceLang): string | null {
  let best: { name: string; len: number; pos: number } | null = null;
  for (const cat of categories) {
    const syn = SYNONYMS[cat.name];
    const keywords = [
      cat.name,
      ...cat.labels,
      ...(syn?.all ?? []),
      ...((lang === "es" ? syn?.es : syn?.en) ?? []),
    ];
    for (const kwRaw of keywords) {
      const kw = strip(kwRaw).trim();
      if (!kw) continue;
      const re = new RegExp(`(^|[^a-z0-9])${escapeRegex(kw)}(s|es)?($|[^a-z0-9])`);
      const m = re.exec(text);
      if (!m) continue;
      if (!best || kw.length > best.len || (kw.length === best.len && m.index < best.pos)) {
        best = { name: cat.name, len: kw.length, pos: m.index };
      }
    }
  }
  return best ? best.name : null;
}

export function parseVoiceTransaction(
  transcript: string,
  lang: VoiceLang,
  categories: VoiceCategory[],
): ParsedVoice {
  const tokens = tokenize(transcript);
  const normText = tokens.map((t) => t.norm).join(" ");
  const used = new Set<number>();

  // Amount
  const runs = findRuns(tokens, lang).filter((r) => r.value > 0);
  const run = runs.find((r) => r.currency) ?? runs.find((r) => r.hasDigit) ?? runs[0];
  let amount: number | null = null;
  if (run) {
    amount = run.value;
    for (let i = run.start; i < run.end; i++) used.add(i);
    let k = run.end;
    const decimalWord = tokens[k]?.norm ?? "";
    if (["punto", "coma", "point"].includes(decimalWord)) {
      const fractionRun = findRuns(tokens, lang).find((r) => r.start === k + 1);
      if (fractionRun && Number.isInteger(fractionRun.value) && fractionRun.value < 100) {
        const digits = String(fractionRun.value);
        amount += fractionRun.value / (10 ** digits.length);
        for (let i = k; i < fractionRun.end; i++) used.add(i);
        k = fractionRun.end;
      }
    }
    if (CURRENCY.has(tokens[k]?.norm ?? "")) k++;
    const connector = tokens[k]?.norm ?? "";
    if (connector === "con" || connector === "y" || connector === "and" || connector === "with") {
      const centsRun = findRuns(tokens, lang).find((r) => r.start === k + 1);
      const centsWord = centsRun ? CENTS.has(tokens[centsRun.end]?.norm ?? "") : false;
      if (
        centsRun &&
        Number.isInteger(centsRun.value) &&
        centsRun.value > 0 &&
        centsRun.value < 100 &&
        Number.isInteger(amount) &&
        (centsWord || connector === "con")
      ) {
        amount += centsRun.value / 100;
        for (let i = k; i < centsRun.end + (centsWord ? 1 : 0); i++) used.add(i);
      }
    }
    amount = Math.round(amount * 100) / 100;
  }

  // Type
  let type: "expense" | "income" = "expense";
  if (INCOME_PHRASES.test(normText)) {
    type = "income";
  } else {
    for (const tok of tokens) {
      if (INCOME_WORDS.has(tok.norm)) {
        type = "income";
        break;
      }
      if (EXPENSE_WORDS.has(tok.norm)) break;
    }
  }

  const category = matchCategory(normText, categories.filter((c) =>
    type === "income" ? c.type === "income" : c.type !== "income",
  ), lang);

  // Description: whatever is left once the amount, currency and verbs are gone.
  const rest = tokens.filter(
    (tok, i) =>
      !used.has(i) &&
      !CURRENCY.has(tok.norm) &&
      !CENTS.has(tok.norm) &&
      !EXPENSE_WORDS.has(tok.norm) &&
      !(INCOME_WORDS.has(tok.norm) && !["salario", "sueldo", "salary", "paycheck"].includes(tok.norm)),
  );
  while (rest.length && STOPWORDS.has(rest[0]?.norm ?? "")) rest.shift();
  while (rest.length && STOPWORDS.has(rest[rest.length - 1]?.norm ?? "")) rest.pop();
  const words = rest.map((t) => t.raw.replace(/[$€]/g, "")).filter(Boolean).join(" ");
  const description = words ? words.charAt(0).toUpperCase() + words.slice(1) : "";

  return { amount, type, category, description };
}
