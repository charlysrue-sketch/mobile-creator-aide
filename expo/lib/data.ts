import { useMemo } from "react";

import { getProfile, listBudgets, listCategories, listTransactions, type ListTransactionsOutput } from "./api.gen";
import { useCached } from "./cache";
import type { Category } from "./categories";
import { useSession } from "./session";

export type Transaction = ListTransactionsOutput["transactions"][number];

export function useCategories() {
  const { userId } = useSession();
  const result = useCached(userId ? `${userId}:categories` : null, listCategories);
  const categories = useMemo<Category[]>(() => result.data?.categories ?? [], [result.data]);
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  return { ...result, categories, byId };
}

export function useMonthTransactions(yearMonth: string) {
  const { userId } = useSession();
  const result = useCached(userId ? `${userId}:tx:${yearMonth}` : null, () => listTransactions({ yearMonth }));
  const transactions = useMemo<Transaction[]>(() => result.data?.transactions ?? [], [result.data]);
  return { ...result, transactions };
}

export function useMonthBudgets(yearMonth: string) {
  const { userId } = useSession();
  const result = useCached(userId ? `${userId}:budgets:${yearMonth}` : null, () => listBudgets({ yearMonth }));
  return { ...result, budgets: result.data?.budgets ?? [] };
}

export function useProfile() {
  const { userId } = useSession();
  return useCached(userId ? `${userId}:profile` : null, getProfile);
}

export function totals(transactions: Transaction[]) {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") income += tx.amount;
    else expense += tx.amount;
  }
  const balance = income - expense;
  // As on the web: the share of the month's income that is still left.
  const health = income > 0 ? Math.max(0, Math.min(100, Math.round((balance / income) * 100))) : 0;
  return { income, expense, balance, health };
}

/** Expense totals per category, largest first. */
export function spendingByCategory(transactions: Transaction[]): { categoryId: string; amount: number }[] {
  const sums = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === "income") continue;
    sums.set(tx.categoryId, (sums.get(tx.categoryId) ?? 0) + tx.amount);
  }
  return [...sums.entries()].map(([categoryId, amount]) => ({ categoryId, amount })).sort((a, b) => b.amount - a.amount);
}
