import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, DollarSign } from "lucide-react";
import { upsertDailyTransaction, getCategories, getDraft, saveDraft } from "@/lib/finance.functions";
import { MobileNav } from "@/components/mobile-nav";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/transactions/new")({
  component: NewTransactionPage,
});

type IncomeFrequency = "weekly" | "biweekly" | "monthly";
const FREQUENCIES: { value: IncomeFrequency; labelKey: string; multiplier: number }[] = [
  { value: "weekly", labelKey: "tx.weekly", multiplier: 52 / 12 },
  { value: "biweekly", labelKey: "tx.biweekly", multiplier: 26 / 12 },
  { value: "monthly", labelKey: "tx.monthly", multiplier: 1 },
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

function useTransactionDraft() {
  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [incomeAmount, setIncomeAmount] = useState("");
  const [expenses, setExpensesState] = useState<Record<string, string>>({});
  const [frequency, setFrequency] = useState<IncomeFrequency>("monthly");
  const [loaded, setLoaded] = useState(false);
  const [savedIncome, setSavedIncome] = useState(0);
  const [savedExpenses, setSavedExpenses] = useState<Record<string, string>>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load once from DB
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const row = await getDraft();
        if (cancelled || !row) {
          setLoaded(true);
          return;
        }
        const rowMonth = (row as { year_month?: string }).year_month;
        if (rowMonth && rowMonth !== currentMonth) {
          // Nuevo mes: empezar en blanco (los movimientos del mes anterior siguen en el historial)
          setIncomeAmount("");
          setExpensesState({});
          setFrequency((row.frequency ?? "monthly") as IncomeFrequency);
          setSavedIncome(0);
          setSavedExpenses({});
          setLoaded(true);
          return;
        }
        const amt = Number(row.income_amount ?? 0);
        setIncomeAmount(amt > 0 ? String(amt) : "");
        const exp = (row.expenses ?? {}) as Record<string, string>;
        setExpensesState(exp);
        const freq = (row.frequency ?? "monthly") as IncomeFrequency;
        setFrequency(freq);
        setSavedIncome(Number((row as { saved_income_amount?: number }).saved_income_amount ?? 0));
        setSavedExpenses(
          ((row as { saved_expenses?: Record<string, string> }).saved_expenses ?? {}),
        );
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMonth]);

  // Debounced save to DB whenever state changes (after initial load)
  useEffect(() => {
    if (!loaded) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      saveDraft({
        data: {
          income_amount: Number(incomeAmount) || 0,
          frequency,
          expenses,
          year_month: currentMonth,
        },
      }).catch(() => {
        // ignore transient save errors
      });
    }, 500);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [incomeAmount, expenses, frequency, loaded, currentMonth]);

  const setExpenses = useCallback(
    (
      updater:
        | Record<string, string>
        | ((prev: Record<string, string>) => Record<string, string>),
    ) => {
      setExpensesState((prev) =>
        typeof updater === "function" ? updater(prev) : updater,
      );
    },
    [],
  );

  return {
    incomeAmount,
    setIncomeAmount,
    expenses,
    setExpenses,
    frequency,
    setFrequency,
    savedIncome,
    savedExpenses,
    currentMonth,
    markSaved: (income: number, exp: Record<string, string>) => {
      setSavedIncome(income);
      setSavedExpenses(exp);
    },
  };
}

function NewTransactionPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const {
    incomeAmount,
    setIncomeAmount,
    expenses,
    setExpenses,
    frequency,
    setFrequency,
    savedIncome,
    savedExpenses,
    currentMonth,
    markSaved,
  } = useTransactionDraft();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const incomeCategories = (categories ?? []).filter((c) => c.type === "income");
  const expenseCategories = (categories ?? []).filter((c) => c.type === "expense");
  const incomeCategoryId = incomeCategories[0]?.id ?? "";

  const currentIncome = Number(incomeAmount) || 0;
  const hasIncome = currentIncome > 0;
  const showIncomeSuggestion = currentIncome > 0;

  const expenseEntries = EXPENSE_ITEMS.map((name) => {
    const current = Number(expenses[name] ?? "") || 0;
    return { name, amount: current };
  }).filter((e) => e.amount > 0);
  const hasExpense = expenseEntries.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasIncome && !hasExpense) {
      setError(t("tx.errNoAmount"));
      return;
    }
    if (hasIncome && !incomeCategoryId) {
      setError(t("tx.errIncomeCat"));
      return;
    }
    if (hasExpense && expenseCategories.length === 0) {
      setError(t("tx.errExpenseCat"));
      return;
    }
    setSaving(true);
    setError(null);

    try {
      const today = new Date().toISOString().split("T")[0];
      if (hasIncome && incomeCategoryId && currentIncome !== savedIncome) {
        await upsertDailyTransaction({
          data: {
            category_id: incomeCategoryId,
            type: "income",
            amount: currentIncome,
            description: t("tx.income"),
            date: today,
          },
        });
      }
      for (const entry of expenseEntries) {
        const cat = expenseCategories.find((c) => c.name === entry.name);
        if (!cat) continue;
        const prev = Number(savedExpenses[entry.name] ?? "") || 0;
        if (entry.amount === prev) continue;
        await upsertDailyTransaction({
          data: {
            category_id: cat.id,
            type: "expense",
            amount: entry.amount,
            description: null,
            date: today,
          },
        });
      }
      // Persist snapshot of what has now been saved, so we don't duplicate on next submit.
      const newSavedExpenses: Record<string, string> = { ...savedExpenses };
      for (const name of EXPENSE_ITEMS) {
        const current = Number(expenses[name] ?? "") || 0;
        if (current > 0) newSavedExpenses[name] = String(current);
      }
      const newSavedIncome = currentIncome > 0 ? currentIncome : savedIncome;
      markSaved(newSavedIncome, newSavedExpenses);
      await saveDraft({
        data: {
          income_amount: currentIncome,
          frequency,
          expenses,
          year_month: currentMonth,
          saved_income_amount: newSavedIncome,
          saved_expenses: newSavedExpenses,
        },
      }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      navigate({ to: "/transactions" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t("tx.errSave");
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
          {t("tx.back")}
        </button>

        <form onSubmit={handleSubmit} className="py-4">
          <section className="rounded-2xl bg-card p-4 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">{t("tx.income")}</h2>

            <div className="mt-3">
              <span className="text-sm font-medium text-foreground">{t("tx.frequency")}</span>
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
                    {t(f.labelKey)}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-4 block">
              <span className="text-sm font-medium text-foreground">{t("tx.amount")}</span>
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

            {showIncomeSuggestion && (
              <div className="mt-4 rounded-xl border border-income/30 bg-income/5 p-4">
                <p className="text-sm font-semibold text-foreground">{t("tx.suggestion")}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("tx.suggestionDesc")}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-card p-3 shadow-sm">
                    <p className="text-xs font-medium text-muted-foreground">{t("tx.savings10")}</p>
                    <p className="mt-1 text-lg font-bold" style={{ color: "hsl(210 90% 60%)" }}>
                      ${(currentIncome * (FREQUENCIES.find((f) => f.value === frequency)?.multiplier ?? 1) * 0.1).toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-card p-3 shadow-sm">
                    <p className="text-xs font-medium text-muted-foreground">{t("tx.investment20")}</p>
                    <p className="mt-1 text-lg font-bold" style={{ color: "hsl(270 70% 65%)" }}>
                      ${(currentIncome * (FREQUENCIES.find((f) => f.value === frequency)?.multiplier ?? 1) * 0.2).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}

          </section>

          <section className="mt-4 rounded-2xl bg-card p-4 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">{t("tx.expense")}</h2>

            <div className="mt-3 space-y-3">
              {EXPENSE_ITEMS.map((item) => (
                <label key={item} className="block">
                  <span className="text-sm font-medium text-foreground">{t(`expense.${item}`)}</span>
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
                  <h2 className="text-base font-semibold text-foreground">{t("tx.summary")}</h2>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">{t("tx.monthlyIncome")}</dt>
                      <dd className="font-medium text-foreground">${income.toFixed(2)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">{t("tx.expenses")}</dt>
                      <dd className="font-medium text-expense">-${gastos.toFixed(2)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">{t("tx.savingsRow")}</dt>
                      <dd className="font-medium" style={{ color: "hsl(210 90% 60%)" }}>
                        -${savings.toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">{t("tx.investmentRow")}</dt>
                      <dd className="font-medium" style={{ color: "hsl(270 70% 65%)" }}>
                        -${investment.toFixed(2)}
                      </dd>
                    </div>
                    <div className="mt-2 flex justify-between border-t border-border pt-2">
                      <dt className="font-semibold text-foreground">{t("tx.balance")}</dt>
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
            {saving ? t("tx.saving") : t("tx.save")}
          </button>
        </form>
      </div>

      <MobileNav />
    </div>
  );
}
