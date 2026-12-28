export type Lang = "es" | "en";

const two = (n: number) => String(n).padStart(2, "0");

export function money(value: number): string {
  const sign = value < 0 ? "-" : "";
  const [whole = "0", cents = "00"] = Math.abs(value).toFixed(2).split(".");
  return `${sign}$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}

export function yearMonthOf(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}`;
}

export function dateOnly(date: Date): string {
  return `${yearMonthOf(date)}-${two(date.getDate())}`;
}

export function parseDateOnly(value: string): Date {
  const [y = 1970, m = 1, d = 1] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function shiftMonth(yearMonth: string, by: number): string {
  const [y = 1970, m = 1] = yearMonth.split("-").map(Number);
  return yearMonthOf(new Date(y, m - 1 + by, 1));
}

const MONTHS: Record<Lang, string[]> = {
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

export function monthLabel(yearMonth: string, lang: Lang): string {
  const [y = 1970, m = 1] = yearMonth.split("-").map(Number);
  const name = MONTHS[lang][m - 1] ?? "";
  return lang === "es" ? `${name.charAt(0).toUpperCase()}${name.slice(1)} ${y}` : `${name} ${y}`;
}

export function dayLabel(date: string, lang: Lang): string {
  const d = parseDateOnly(date);
  const name = (MONTHS[lang][d.getMonth()] ?? "").slice(0, 3);
  return lang === "es" ? `${d.getDate()} ${name}` : `${name} ${d.getDate()}`;
}

/** Reads an amount the way people type it: "1,250.50", "1250,5", "$40". Null when it is not a positive number. */
export function parseAmount(text: string): number | null {
  let v = text.replace(/[^\d.,]/g, "");
  if (!v) return null;
  const dot = v.lastIndexOf(".");
  const comma = v.lastIndexOf(",");
  if (dot >= 0 && comma >= 0) {
    const decimal = dot > comma ? "." : ",";
    v = v.split(decimal === "." ? "," : ".").join("").replace(decimal, ".");
  } else if (comma >= 0) {
    v = /^\d{1,3}(,\d{3})+$/.test(v) ? v.split(",").join("") : v.replace(",", ".");
  }
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}
