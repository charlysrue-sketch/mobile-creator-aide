import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { Key } from "./i18n";

export interface TabDef {
  name: string;
  title: Key;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

const md = (name: string) => name as AndroidSymbol;

export const tabs: TabDef[] = [
  { name: "index", title: "tab.home", sf: { default: "house", selected: "house.fill" }, md: md("home"), web: md("home") },
  { name: "activity", title: "tab.activity", sf: { default: "list.bullet", selected: "list.bullet" }, md: md("format_list_bulleted"), web: md("format_list_bulleted") },
  { name: "budgets", title: "tab.budgets", sf: { default: "chart.pie", selected: "chart.pie.fill" }, md: md("pie_chart"), web: md("pie_chart") },
  { name: "assistant", title: "tab.assistant", sf: { default: "sparkles", selected: "sparkles" }, md: md("auto_awesome"), web: md("auto_awesome") },
];

export const accent = { light: "#2c8736", dark: "#5bbe62" } as const;
export const accentTint = { light: "#e7f2e6", dark: "#1c2b1f" } as const;
