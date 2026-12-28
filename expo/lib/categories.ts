import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { ListCategoriesOutput } from "./api.gen";
import type { Lang } from "./format";

export type Category = ListCategoriesOutput["categories"][number];

// English names for the categories stored in Spanish, as on the web app.
const EN: Record<string, string> = {
  Renta: "Rent", Electricidad: "Electricity", Gas: "Gas", "Teléfono": "Phone", Internet: "Internet",
  "Seguro salud": "Health insurance", "Seguro carro": "Car insurance", "Cuota carro": "Car payment",
  Escuela: "School", Otros: "Other", Vivienda: "Housing", Servicios: "Utilities",
  "Alimentación": "Food", Transporte: "Transportation", Salud: "Healthcare", Restaurantes: "Restaurants",
  Ocio: "Entertainment", Compras: "Shopping", Viajes: "Travel", Ahorros: "Savings",
  "Inversiones gasto": "Investments", Deudas: "Debt", Seguros: "Insurance",
  Salario: "Salary", Inversiones: "Investments", Regalos: "Gifts", "Otros ingresos": "Other income",
};
const ES: Record<string, string> = { Ocio: "Entretenimiento", "Inversiones gasto": "Inversiones" };

export function categoryLabel(name: string, lang: Lang): string {
  return (lang === "en" ? EN[name] : ES[name]) ?? name;
}

/** Both names of a category, for matching what was said aloud. */
export function categoryLabels(name: string): string[] {
  return [EN[name], ES[name]].filter((label): label is string => Boolean(label));
}

const GROUPS: Record<string, Record<Lang, string>> = {
  "group.essentials": { es: "Esenciales", en: "Essentials" },
  "group.lifestyle": { es: "Estilo de vida", en: "Lifestyle" },
  "group.financial": { es: "Financiero", en: "Financial" },
};
const GROUP_ORDER = Object.keys(GROUPS);

export function groupLabel(key: string, lang: Lang): string {
  return GROUPS[key]?.[lang] ?? key.replace(/^group\./, "");
}

/** Expense categories as the web form offers them: the grouped ones, in group order. */
export function expenseGroups(categories: Category[]): { key: string; items: Category[] }[] {
  const expense = categories.filter((c) => c.type !== "income");
  const grouped = expense.filter((c) => c.groupKey);
  if (grouped.length === 0) return expense.length ? [{ key: "", items: expense }] : [];
  const keys = [...new Set(grouped.map((c) => c.groupKey ?? ""))].sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a);
    const ib = GROUP_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return keys.map((key) => ({ key, items: grouped.filter((c) => c.groupKey === key) }));
}

type Glyph = { ios: SFSymbol; android: AndroidSymbol };
const glyph = (ios: SFSymbol, android: string): Glyph => ({ ios, android: android as AndroidSymbol });

const GLYPHS: Record<string, Glyph> = {
  Renta: glyph("house", "home"), Vivienda: glyph("house", "home"),
  Electricidad: glyph("bolt", "bolt"), Gas: glyph("flame", "local_fire_department"),
  "Teléfono": glyph("phone", "call"), Internet: glyph("wifi", "wifi"),
  "Seguro salud": glyph("heart", "favorite"), "Seguro carro": glyph("car", "directions_car"),
  "Cuota carro": glyph("car", "directions_car"), Escuela: glyph("graduationcap", "school"),
  Otros: glyph("ellipsis", "more_horiz"), Servicios: glyph("lightbulb", "lightbulb"),
  "Alimentación": glyph("cart", "shopping_cart"), Transporte: glyph("bus", "directions_bus"),
  Salud: glyph("cross.case", "medical_services"), Restaurantes: glyph("fork.knife", "restaurant"),
  Ocio: glyph("film", "movie"), Compras: glyph("bag", "shopping_bag"), Viajes: glyph("airplane", "flight"),
  Ahorros: glyph("banknote", "savings"), "Inversiones gasto": glyph("chart.line.uptrend.xyaxis", "trending_up"),
  Deudas: glyph("creditcard", "credit_card"), Seguros: glyph("shield", "shield"),
};
const INCOME_GLYPH = glyph("arrow.down.left", "south_west");
const DEFAULT_GLYPH = glyph("doc.text", "receipt_long");

export function categoryGlyph(category: Pick<Category, "name" | "type"> | undefined): Glyph {
  if (!category) return DEFAULT_GLYPH;
  if (category.type === "income") return INCOME_GLYPH;
  return GLYPHS[category.name] ?? DEFAULT_GLYPH;
}
