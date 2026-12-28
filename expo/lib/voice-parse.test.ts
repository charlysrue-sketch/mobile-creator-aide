import { expect, test } from "bun:test";

import { parseVoiceTransaction, type VoiceCategory } from "./voice-parse";

const categories: VoiceCategory[] = [
  { name: "Alimentación", labels: ["Food"], type: "expense" },
  { name: "Restaurantes", labels: ["Restaurants"], type: "expense" },
  { name: "Salario", labels: ["Salary"], type: "income" },
];

test("Spanish expense: gasté 40 dólares en supermercado", () => {
  const parsed = parseVoiceTransaction("gasté 40 dólares en supermercado", "es", categories);
  expect(parsed).toMatchObject({ amount: 40, type: "expense", category: "Alimentación" });
});

test("English expense: I spent 25 on food", () => {
  const parsed = parseVoiceTransaction("I spent 25 on food", "en", categories);
  expect(parsed).toMatchObject({ amount: 25, type: "expense", category: "Alimentación" });
});

test("Spanish income: recibí 500 de salario", () => {
  const parsed = parseVoiceTransaction("recibí 500 de salario", "es", categories);
  expect(parsed).toMatchObject({ amount: 500, type: "income", category: "Salario" });
});

test("no amount is reported as null, never guessed", () => {
  expect(parseVoiceTransaction("gasté en supermercado", "es", categories).amount).toBeNull();
});
