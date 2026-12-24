import { describe, expect, it } from "vitest";
import { parseVoiceTransaction, type VoiceCategory } from "../lib/voice-parse";

const cats: VoiceCategory[] = [
  { name: "Alimentación", labels: ["Alimentación", "Food"] },
  { name: "Restaurantes", labels: ["Restaurantes", "Restaurants"] },
  { name: "Transporte", labels: ["Transporte", "Transportation"] },
  { name: "Vivienda", labels: ["Vivienda", "Housing"] },
  { name: "Servicios", labels: ["Servicios", "Utilities"] },
];

describe("parseVoiceTransaction", () => {
  it("reads a Spanish expense with a currency word", () => {
    expect(parseVoiceTransaction("gasté 40 dólares en supermercado", "es", cats)).toEqual({
      amount: 40, type: "expense", category: "Alimentación", description: "Supermercado",
    });
  });

  it("reads an English expense", () => {
    expect(parseVoiceTransaction("I spent 25 on food", "en", cats)).toEqual({
      amount: 25, type: "expense", category: "Alimentación", description: "Food",
    });
  });

  it("reads income from recibí", () => {
    expect(parseVoiceTransaction("recibí 500 de salario", "es", cats)).toEqual({
      amount: 500, type: "income", category: null, description: "Salario",
    });
  });

  it("treats cobré, gané and got paid as income; pagué and compré as expense", () => {
    expect(parseVoiceTransaction("cobré 300", "es", cats).type).toBe("income");
    expect(parseVoiceTransaction("gané 80 dólares", "es", cats).type).toBe("income");
    expect(parseVoiceTransaction("I got paid 900", "en", cats).type).toBe("income");
    expect(parseVoiceTransaction("pagué 60 de luz", "es", cats).type).toBe("expense");
    expect(parseVoiceTransaction("compré zapatos por 45", "es", cats).type).toBe("expense");
  });

  it("reads amounts spoken as words", () => {
    expect(parseVoiceTransaction("gasté treinta y cinco en gasolina", "es", cats)).toMatchObject({
      amount: 35, category: "Transporte",
    });
    expect(parseVoiceTransaction("pagué mil doscientos de renta", "es", cats)).toMatchObject({
      amount: 1200, category: "Vivienda",
    });
    expect(
      parseVoiceTransaction("I paid two hundred and fifty for rent", "en", cats),
    ).toMatchObject({ amount: 250, category: "Vivienda" });
    expect(parseVoiceTransaction("I spent twenty-five on lunch", "en", cats)).toMatchObject({
      amount: 25, category: "Restaurantes",
    });
  });

  it("reads symbols, thousands separators and cents", () => {
    expect(parseVoiceTransaction("gasté $1,500 en renta", "es", cats).amount).toBe(1500);
    expect(parseVoiceTransaction("gasté 1.500 en renta", "es", cats).amount).toBe(1500);
    expect(parseVoiceTransaction("I spent 12.50 on coffee", "en", cats).amount).toBe(12.5);
    expect(parseVoiceTransaction("gasté 40 con 50 en taxi", "es", cats).amount).toBe(40.5);
    expect(parseVoiceTransaction("gasté 5 mil en renta", "es", cats).amount).toBe(5000);
  });

  it("does not mistake 'una' or item counts for the amount", () => {
    expect(parseVoiceTransaction("compré una pizza por 20 dólares", "es", cats).amount).toBe(20);
    expect(parseVoiceTransaction("compré 2 pizzas por 30 dólares", "es", cats).amount).toBe(30);
  });

  it("returns no amount when none was said", () => {
    expect(parseVoiceTransaction("compré comida", "es", cats).amount).toBeNull();
  });

  it("leaves the category open when nothing matches", () => {
    expect(parseVoiceTransaction("gasté 15 en un regalo", "es", cats)).toMatchObject({
      amount: 15, type: "expense", category: null, description: "Regalo",
    });
  });
});


describe("more spoken amounts and categories", () => {
  it("reads spoken decimals", () => {
    expect(parseVoiceTransaction("gasté cuarenta punto cinco en comida", "es", cats).amount).toBe(40.5);
    expect(parseVoiceTransaction("I paid twenty dollars and fifty cents for food", "en", cats).amount).toBe(20.5);
  });
  it("matches the user's income category, not an expense category", () => {
    expect(parseVoiceTransaction("recibí 500 de salario", "es", [
      ...cats, { name: "Salario", type: "income", labels: ["Salary"] },
    ])).toMatchObject({ category: "Salario", type: "income", amount: 500 });
  });
  it("does not choose a category absent from the user's list", () => {
    expect(parseVoiceTransaction("gasté 20 en supermercado", "es", [
      { name: "Transporte", labels: ["Transportation"] },
    ]).category).toBeNull();
  });
});
