import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PiggyBank, ChevronLeft, ChevronRight } from "lucide-react";
import { getCategories, getBudgets, getTransactions, upsertBudget } from "@/lib/finance.functions";
import { formatCurrency, formatYearMonth } from "@/lib/utils";
import { MobileNav } from "@/components/mobile-nav";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/budget")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: BudgetPage,
});

type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];
type Budget = Database["public"]["Tables"]["monthly_budgets"]["Row"];

function BudgetPage() {
  const queryClient = useQueryClient();
  const [yearMonth, setYearMonth] = useState(currentYearMonth());
  const [editing, setEditing] = useState<string | null>(null);
  const [amount, setAmount] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const { data: budgets } = useQuery({
    queryKey: ["budgets", yearMonth],
    queryFn: () => getBudgets({ data: { yearMonth } }),
  });

  const { data: transactions } = useQuery({
    queryKey: ["transactions", yearMonth],
    queryFn: () => getTransactions({ data: { yearMonth } }),
  });

  const expenseCategories = (categories ?? []).filter((c) => c.type === "expense");

  function spentForCategory(categoryId: string) {
    return (transactions ?? [])
      .filter((t: Transaction) => t.category_id === categoryId && t.type === "expense")
      .reduce((sum: number, t: Transaction) => sum + t.amount, 0);
  }

  async function saveBudget(categoryId: string) {
    await upsertBudget({
      data: {
        category_id: categoryId,
        year_month: yearMonth,
        amount: Number(amount) || 0,
      },
    });
    queryClient.invalidateQueries({ queryKey: ["budgets"] });
    setEditing(null);
    setAmount("");
  }

  function prevMonth() {
    setYearMonth(shiftYearMonth(yearMonth, -1));
  }

  function nextMonth() {
    setYearMonth(shiftYearMonth(yearMonth, 1));
  }

  return (
    <div className="flex min-h-screen flex-col bg-background pb-24">
      <header className="safe-top bg-primary px-6 pb-6 pt-6 text-primary-foreground">
        <div className="mx-auto max-w-md">
          <h1 className="text-2xl font-bold">Presupuesto mensual</h1>
          <p className="text-sm opacity-90">Asigna límites por categoría</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pt-5">
        <div className="flex items-center justify-between rounded-2xl bg-card p-4 shadow-sm">
          <button
            onClick={prevMonth}
            className="grid h-8 w-8 place-items-center rounded-full bg-muted text-foreground"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="font-semibold capitalize text-foreground">
            {formatYearMonth(yearMonth)}
          </span>
          <button
            onClick={nextMonth}
            className="grid h-8 w-8 place-items-center rounded-full bg-muted text-foreground"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {expenseCategories.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Cargando categorías...</p>
          ) : (
            expenseCategories.map((c) => {
              const budget = (budgets ?? []).find((b: Budget) => b.category_id === c.id);
              const spent = spentForCategory(c.id);
              const limit = budget?.amount ?? 0;
              const percent = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;

              return (
                <div key={c.id} className="rounded-2xl bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                        <PiggyBank className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{c.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Gastado {formatCurrency(spent)}{" "}
                          {limit > 0 ? `de ${formatCurrency(limit)}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setEditing(c.id);
                        setAmount(budget?.amount ? String(budget.amount) : "");
                      }}
                      className="text-sm font-medium text-primary"
                    >
                      {budget ? "Editar" : "Fijar"}
                    </button>
                  </div>

                  {limit > 0 && (
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full transition-all ${percent >= 100 ? "bg-expense" : "bg-primary"}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  )}

                  {editing === c.id && (
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                        placeholder="Presupuesto"
                      />
                      <button
                        onClick={() => saveBudget(c.id)}
                        className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                      >
                        Guardar
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>

      <MobileNav />
    </div>
  );
}

function currentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftYearMonth(yearMonth: string, delta: number): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1 + delta);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
