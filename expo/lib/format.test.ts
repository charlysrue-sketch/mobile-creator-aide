import { expect, test } from "bun:test";

import { money, parseAmount, shiftMonth } from "./format";

test("amounts are read the way people type them", () => {
  expect(parseAmount("1,250.50")).toBe(1250.5);
  expect(parseAmount("1250,5")).toBe(1250.5);
  expect(parseAmount("$40")).toBe(40);
  expect(parseAmount("0")).toBeNull();
  expect(parseAmount("abc")).toBeNull();
});

test("money and months", () => {
  expect(money(-1234.5)).toBe("-$1,234.50");
  expect(shiftMonth("2026-01", -1)).toBe("2025-12");
});
