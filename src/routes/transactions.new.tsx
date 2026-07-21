import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, DollarSign } from "lucide-react";
import { createTransaction, getCategories } from "@/lib/finance.functions";
import { MobileNav } from "@/components/mobile-nav";

export const Route = createFileRoute("/transactions/new")({
  component: NewTransactionPage,
});

type IncomeFrequency = "weekly" | "biweekly" | "monthly";
const FREQUENCIES: { value: IncomeFrequency; label: string; multiplier: number }[] = [
  { value: "weekly", label: "Semanal", multiplier: 52 / 12 },
  { value: "biweekly", label: "Quincenal", multiplier: 26 / 12 },
  { value: "monthly", label: "Mensual", multiplier: 1 },
];

const EXPENSE_ITEMS = [
  "Renta",
  "Electricidad",
  "Gas",
  "Teléfono",
  "Internet",
  "Seguro salud",
  "Seguro carro",
  "Cuota carro",
  "Escuela",
  "Otros",
] as const;

const DRAFT_KEY = "transaction_draft";

type Draft = {
  incomeAmount: string;
  expenses: Record<string, string>;
  frequency: IncomeFrequency;
};

function useTransactionDraft() {
  const readDraft = (): Draft => {
    if (typeof window === "undefined") {
      return { incomeAmount: "", expenses: {}, frequency: "monthly" };
    }
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Draft>;
        return {
          incomeAmount: parsed.incomeAmount ?? "",
          expenses: parsed.expenses ?? {},
          frequency: parsed.frequency ?? "monthly",
        };
      }
    } catch {
      // ignore corrupt draft
    }
    return { incomeAmount: "", expenses: {}, frequency: "monthly" };
  };

  const [incomeAmount, setIncomeAmountState] = useState("");
  const [expenses, setExpensesState] = useState<Record<string, string>>({});
  const [frequency, setFrequencyState] = useState<IncomeFrequency>("monthly");

  // Load once on mount (client-only, avoids SSR hydration mismatch).
  useEffect(() => {
    const d = readDraft();
    setIncomeAmountState(d.incomeAmount);
    setExpensesState(d.expenses);
    setFrequencyState(d.frequency);
  }, []);

  const persist = useCallback((next: Partial<Draft>) => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      const current = raw ? (JSON.parse(raw) as Partial<Draft>) : {};
      const merged: Draft = {
        incomeAmount: next.incomeAmount ?? current.incomeAmount ?? "",
        expenses: next.expenses ?? current.expenses ?? {},
        frequency: next.frequency ?? current.frequency ?? "monthly",
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
  }, []);

  const setIncomeAmount = useCallback(
    (v: string) => {
      setIncomeAmountState(v);
      persist({ incomeAmount: v });
    },
    [persist],
  );

  const setExpenses = useCallback(
    (updater: Record<string, string> | ((prev: Record<string, string>) => Record<string, string>)) => {
      setExpensesState((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        persist({ expenses: next });
        return next;
      });
    },
    [persist],
  );

  const setFrequency = useCallback(
    (v: IncomeFrequency) => {
      setFrequencyState(v);
      persist({ frequency: v });
    },
    [persist],
  );

  const clearDraft = useCallback(() => {
    localStorage.removeItem(DRAFT_KEY);
  }, []);

  return {
    incomeAmount,
    setIncomeAmount,
    expenses,
    setExpenses,
    frequency,
    setFrequency,
    clearDraft,
  };
}

function NewTransactionPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { incomeAmount, setIncomeAmount, expenses, setExpenses, frequency, setFrequency } =
    useTransactionDraft();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const incomeCategories = (categories ?? []).filter((c) => c.type === "income");
  const expenseCategories = (categories ?? []).filter((c) => c.type === "expense");
  const incomeCategoryId = incomeCategories[0]?.id ?? "";

  const hasIncome = Number(incomeAmount) > 0;
  const expenseEntries = EXPENSE_ITEMS.map((name) => ({
    name,
    amount: Number(expenses[name] ?? ""),
  })).filter((e) => e.amount > 0);
  const hasExpense = expenseEntries.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasIncome && !hasExpense) {
      setError("Ingresa un monto de ingreso o de gasto.");
      return;
    }
    if (hasIncome && !incomeCategoryId) {
      setError("No se pudo cargar la categoría de ingreso. Recarga la página.");
      return;
    }
    if (hasExpense && expenseCategories.length === 0) {
      setError("No se pudieron cargar las categorías de gasto. Recarga la página.");
      return;
    }
    setSaving(true);
    setError(null);

    try {
      const today = new Date().toISOString().split("T")[0];
      if (hasIncome && incomeCategoryId) {
        const freqLabel = FREQUENCIES.find((f) => f.value === frequency)?.label;
        await createTransaction({
          data: {
            category_id: incomeCategoryId,
            type: "income",
            amount: Number(incomeAmount),
            description: `[${freqLabel}]`,
            date: today,
          },
        });
      }
      for (const entry of expenseEntries) {
        const cat = expenseCategories.find((c) => c.name === entry.name);
        if (!cat) continue;
        await createTransaction({
          data: {
            category_id: cat.id,
            type: "expense",
            amount: entry.amount,
            description: null,
            date: today,
          },
        });
      }
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      navigate({ to: "/transactions" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "No se pudo guardar el movimiento.";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background pb-24">
      <div className="mx-auto w-full max-w-md px-4">
        <button
          onClick={() => navigate({ to: "/transactions" })}
          className="mt-4 flex items-center gap-2 text-sm font-medium text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </button>

        <form onSubmit={handleSubmit} className="py-4">
          <section className="rounded-2xl bg-card p-4 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">Ingreso</h2>

            <div className="mt-3">
              <span className="text-sm font-medium text-foreground">Frecuencia</span>
              <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
                {FREQUENCIES.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFrequency(f.value)}
                    className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                      frequency === f.value ? "bg-income text-white" : "text-muted-foreground"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-4 block">
              <span className="text-sm font-medium text-foreground">Monto</span>
              <div className="relative mt-1">
                <DollarSign className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={incomeAmount}
                  onChange={(e) => setIncomeAmount(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-foreground outline-none focus:ring-2 focus:ring-ring"
                  placeholder="0.00"
                />
              </div>
            </label>

            {hasIncome && (
              <div className="mt-4 rounded-xl border border-income/30 bg-income/5 p-4">
                <p className="text-sm font-semibold text-foreground">Sugerencia (mensual)</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Basado en tu ingreso mensualizado, te sugerimos destinar:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-card p-3 shadow-sm">
                    <p className="text-xs font-medium text-muted-foreground">10% a Ahorro</p>
                    <p className="mt-1 text-lg font-bold" style={{ color: "hsl(210 90% 60%)" }}>
                      ${(Number(incomeAmount) * (FREQUENCIES.find((f) => f.value === frequency)?.multiplier ?? 1) * 0.1).toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-card p-3 shadow-sm">
                    <p className="text-xs font-medium text-muted-foreground">20% a Inversión</p>
                    <p className="mt-1 text-lg font-bold" style={{ color: "hsl(270 70% 65%)" }}>
                      ${(Number(incomeAmount) * (FREQUENCIES.find((f) => f.value === frequency)?.multiplier ?? 1) * 0.2).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="mt-4 rounded-2xl bg-card p-4 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">Gasto</h2>

            <div className="mt-3 space-y-3">
              {EXPENSE_ITEMS.map((item) => (
                <label key={item} className="block">
                  <span className="text-sm font-medium text-foreground">{item}</span>
                  <div className="relative mt-1">
                    <DollarSign className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={expenses[item] ?? ""}
                      onChange={(e) => setExpenses((prev) => ({ ...prev, [item]: e.target.value }))}
                      className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-foreground outline-none focus:ring-2 focus:ring-ring"
                      placeholder="0.00"
                    />
                  </div>
                </label>
              ))}
            </div>
          </section>

          {(hasIncome || hasExpense) && (
            (() => {
              const raw = Number(incomeAmount) || 0;
              const multiplier = FREQUENCIES.find((f) => f.value === frequency)?.multiplier ?? 1;
              const income = raw * multiplier;
              const savings = income * 0.1;
              const investment = income * 0.2;
              const gastos = expenseEntries.reduce((s, e) => s + e.amount, 0);
              const saldo = income - gastos - savings - investment;
              return (
                <section className="mt-4 rounded-2xl bg-card p-4 shadow-sm">
                  <h2 className="text-base font-semibold text-foreground">Resumen mensual</h2>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Ingreso mensual</dt>
                      <dd className="font-medium text-foreground">${income.toFixed(2)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Gastos</dt>
                      <dd className="font-medium text-expense">-${gastos.toFixed(2)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Ahorro (10%)</dt>
                      <dd className="font-medium" style={{ color: "hsl(210 90% 60%)" }}>
                        -${savings.toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Inversión (20%)</dt>
                      <dd className="font-medium" style={{ color: "hsl(270 70% 65%)" }}>
                        -${investment.toFixed(2)}
                      </dd>
                    </div>
                    <div className="mt-2 flex justify-between border-t border-border pt-2">
                      <dt className="font-semibold text-foreground">Saldo</dt>
                      <dd
                        className={`text-lg font-bold ${saldo >= 0 ? "text-income" : "text-expense"}`}
                      >
                        ${saldo.toFixed(2)}
                      </dd>
                    </div>
                  </dl>
                </section>
              );
            })()
          )}

          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

          <button
            type="submit"
            disabled={saving || (!hasIncome && !hasExpense)}
            className="mt-6 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar movimiento"}
          </button>
        </form>
      </div>

      <MobileNav />
    </div>
  );
}
