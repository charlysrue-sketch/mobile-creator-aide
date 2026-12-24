import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, DollarSign, Mic, Plus, X } from "lucide-react";
import { z } from "zod";
import { track } from "@/hooks/use-analytics";
import { upsertDailyTransaction, getCategories, getDraft, saveDraft } from "@/lib/finance.functions";
import { MobileNav } from "@/components/mobile-nav";
import { useLanguage } from "@/hooks/use-language";
import { getExpenseIcon } from "@/lib/expense-icons";

export const Route = createFileRoute("/transactions/new")({
  head: () => ({ meta: [
    { title: "Cresia — Add transaction" },
    { name: "description", content: "Enter and review income and expenses, by typing or voice, before saving in Cresia." },
    { property: "og:title", content: "Cresia — Add transaction" },
    { property: "og:description", content: "Enter and review income and expenses, by typing or voice, before saving in Cresia." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: NewTransactionPage,
  validateSearch: (search: Record<string, unknown>) =>
    z
      .object({
        cat: z.string().optional(),
        // Voice entry pre-fill: transcript, amount, type, category, description.
        vt: z.string().optional(),
        va: z.string().optional(),
        vk: z.string().optional(),
        vc: z.string().optional(),
        vd: z.string().optional(),
      })
      .parse(search),
});

type IncomeFrequency = "weekly" | "biweekly" | "monthly";
const FREQUENCIES: { value: IncomeFrequency; labelKey: string; multiplier: number }[] = [
  { value: "weekly", labelKey: "tx.weekly", multiplier: 52 / 12 },
  { value: "biweekly", labelKey: "tx.biweekly", multiplier: 26 / 12 },
  { value: "monthly", labelKey: "tx.monthly", multiplier: 1 },
];

const GROUP_ORDER = ["group.essentials", "group.lifestyle", "group.financial"];

type VoiceInfo = {
  transcript: string;
  amount: string;
  type: "income" | "expense";
  category: string | null;
  description: string;
};

// Put an amount in the first empty row of a category, or in a new row.
function withAmountRow(rows: string[] | undefined, value: string): string[] {
  const arr = [...(rows ?? [])];
  const empty = arr.findIndex((r) => r === "");
  if (empty >= 0) arr[empty] = value;
  else arr.push(value);
  return arr;
}

type ExpenseCategory = { id: string; name: string; group_key: string | null; sort_order: number };

function buildExpenseGroups(cats: ExpenseCategory[]) {
  const grouped = new Map<string, ExpenseCategory[]>();
  for (const cat of cats) {
    if (!cat.group_key) continue;
    const list = grouped.get(cat.group_key) ?? [];
    list.push(cat);
    grouped.set(cat.group_key, list);
  }
  const keys = [
    ...GROUP_ORDER.filter((k) => grouped.has(k)),
    ...[...grouped.keys()].filter((k) => !GROUP_ORDER.includes(k)),
  ];
  return keys.map((key) => ({
    key,
    items: (grouped.get(key) ?? [])
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      .map((c) => c.name),
  }));
}

function useTransactionDraft(pauseAutosave: boolean) {
  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [incomeAmount, setIncomeAmount] = useState("");
  const [expenses, setExpensesState] = useState<Record<string, string[]>>({});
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
        const row = await getDraft({ data: { yearMonth: currentMonth } });
        if (cancelled || !row) {
          setLoaded(true);
          return;
        }
        const amt = Number(row.income_amount ?? 0);
        setIncomeAmount(amt > 0 ? String(amt) : "");
        const rawExp = (row.expenses ?? {}) as Record<string, unknown>;
        const exp: Record<string, string[]> = {};
        for (const [k, v] of Object.entries(rawExp)) {
          const arr = Array.isArray(v)
            ? v.map((x) => String(x ?? "")).filter((x) => x !== "")
            : v !== undefined && v !== null && String(v) !== ""
              ? [String(v)]
              : [];
          if (arr.length) exp[k] = arr;
        }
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
    if (!loaded || pauseAutosave) return;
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
  }, [incomeAmount, expenses, frequency, loaded, currentMonth, pauseAutosave]);

  const setExpenses = useCallback(
    (
      updater:
        | Record<string, string[]>
        | ((prev: Record<string, string[]>) => Record<string, string[]>),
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
    loaded,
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
  const search = Route.useSearch();
  const [voiceInfo, setVoiceInfo] = useState<VoiceInfo | null>(null);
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
    loaded,
    markSaved,
  } = useTransactionDraft(Boolean(search.vt) || voiceInfo !== null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const incomeCategories = (categories ?? []).filter((c) => c.type === "income");
  const expenseCategories = (categories ?? []).filter((c) => c.type === "expense");
  const incomeCategoryId =
    (voiceInfo?.type === "income"
      ? incomeCategories.find((c) => c.name === voiceInfo.category)?.id
      : undefined) ?? incomeCategories[0]?.id ?? "";

  const expenseGroups = buildExpenseGroups(expenseCategories as ExpenseCategory[]);
  const expenseItems: string[] = expenseGroups.flatMap((g) => g.items);

  const selectedItems = expenseItems.filter((name) => expenses[name] !== undefined);

  function toggleItem(name: string) {
    setExpenses((prev) => {
      const next = { ...prev };
      if (next[name] !== undefined) delete next[name];
      else next[name] = [""];
      return next;
    });
  }

  function addRow(name: string) {
    setExpenses((prev) => ({
      ...prev,
      [name]: [...(prev[name] ?? []), ""],
    }));
  }

  function removeRow(name: string, idx: number) {
    setExpenses((prev) => {
      const arr = (prev[name] ?? []).filter((_, i) => i !== idx);
      const next = { ...prev };
      if (arr.length) next[name] = arr;
      else delete next[name];
      return next;
    });
  }

  function setRowAmount(name: string, idx: number, value: string) {
    setExpenses((prev) => {
      const arr = [...(prev[name] ?? [])];
      arr[idx] = value;
      return { ...prev, [name]: arr };
    });
  }

  // Spoken values stay in React state, not the auto-saved draft, until Save.
  const spokenAmount = Number(voiceInfo?.amount) || 0;
  const effectiveExpenses = { ...expenses };
  if (voiceInfo?.type === "expense" && voiceInfo.category && spokenAmount > 0) {
    effectiveExpenses[voiceInfo.category] = withAmountRow(
      expenses[voiceInfo.category], String(spokenAmount),
    );
  }
  const currentIncome = (Number(incomeAmount) || 0) +
    (voiceInfo?.type === "income" ? spokenAmount : 0);
  const hasIncome = currentIncome > 0;
  const showIncomeSuggestion = currentIncome > 0;

  const expenseEntries = expenseItems
    .map((name) => {
      const rows = (effectiveExpenses[name] ?? []).map((v) => Number(v) || 0);
      const current = rows.reduce((s, n) => s + n, 0);
      return { name, amount: current };
    })
    .filter((e) => e.amount > 0);
  const hasExpense = expenseEntries.length > 0;

  // Pre-select the category passed via ?cat= (from the "+" button on a row).
  const catFromSearch = search.cat;
  const catAppliedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded || !catFromSearch || !categories) return;
    if (catAppliedRef.current === catFromSearch) return;
    const exists = expenseItems.includes(catFromSearch);
    if (!exists) return;
    catAppliedRef.current = catFromSearch;
    setExpenses((prev) => (prev[catFromSearch] !== undefined ? prev : { ...prev, [catFromSearch]: [""] }));
    setPickerOpen(false);
  }, [loaded, catFromSearch, categories, expenseItems, setExpenses]);

  // Pre-fill the editable review fields in this form; no writes occur here.
  const voiceAppliedRef = useRef(false);
  useEffect(() => {
    if (!loaded || !categories || !search.vt || voiceAppliedRef.current) return;
    voiceAppliedRef.current = true;
    const amount = Number(search.va);
    const type = search.vk === "income" ? "income" : "expense";
    const available = type === "income" ? incomeCategories : expenseCategories.filter((c) => c.group_key);
    const category = available.find((c) => c.name === search.vc)?.name ??
      (type === "income" ? incomeCategories[0]?.name ?? null : null);
    setVoiceInfo({
      transcript: search.vt,
      amount: Number.isFinite(amount) && amount > 0 ? String(amount) : "",
      type,
      category,
      description: search.vd?.slice(0, 200) ?? "",
    });
    void navigate({ to: "/transactions/new", search: {}, replace: true });
  }, [loaded, categories, search, incomeCategories, expenseCategories, navigate]);

  function discardVoice() {
    setVoiceInfo(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (voiceInfo && (!Number.isFinite(spokenAmount) || spokenAmount <= 0 || !voiceInfo.category)) {
      setError(t(!voiceInfo.category ? "voice.chooseCategory" : "tx.errNoAmount"));
      return;
    }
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
            description: voiceInfo?.type === "income" ? voiceInfo.description || t("tx.income") : t("tx.income"),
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
            description: voiceInfo?.type === "expense" && voiceInfo.category === entry.name ? voiceInfo.description || null : null,
            date: today,
          },
        });
      }
      // Persist snapshot of what has now been saved, so we don't duplicate on next submit.
      const newSavedExpenses: Record<string, string> = { ...savedExpenses };
      for (const name of expenseItems) {
        const rows = (effectiveExpenses[name] ?? []).map((v) => Number(v) || 0);
        const current = rows.reduce((s, n) => s + n, 0);
        if (current > 0) newSavedExpenses[name] = String(current);
      }
      const newSavedIncome = currentIncome > 0 ? currentIncome : savedIncome;
      markSaved(newSavedIncome, newSavedExpenses);
      await saveDraft({
        data: {
          income_amount: currentIncome,
          frequency,
          expenses: effectiveExpenses,
          year_month: currentMonth,
          saved_income_amount: newSavedIncome,
          saved_expenses: newSavedExpenses,
        },
      }).catch(() => {});
      void track("transaction_created", { oncePerDay: false });
      if (hasIncome) void track("income_saved", { oncePerDay: false });
      if (hasExpense) void track("expense_saved", { oncePerDay: false });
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
          {voiceInfo && (
            <section aria-label={t("voice.bannerTitle")} className="mb-4 rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Mic className="h-4 w-4" />
                  </span>
                  {t("voice.bannerTitle")}
                </h2>
                <button
                  type="button"
                  onClick={discardVoice}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted"
                >
                  {t("voice.discard")}
                </button>
              </div>
              <p className="mt-3 text-sm text-foreground">
                <span className="font-medium">{t("voice.youSaid")}:</span> “{voiceInfo.transcript}”
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <label>
                  <span className="text-xs text-muted-foreground">{t("voice.type")}</span>
                  <select
                    value={voiceInfo.type}
                    onChange={(e) => setVoiceInfo({ ...voiceInfo,
                      type: e.target.value === "income" ? "income" : "expense",
                      category: e.target.value === "income" ? incomeCategories[0]?.name ?? null : null,
                    })}
                    className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-foreground"
                  >
                    <option value="expense">{t("voice.typeExpense")}</option>
                    <option value="income">{t("voice.typeIncome")}</option>
                  </select>
                </label>
                <label>
                  <span className="text-xs text-muted-foreground">{t("voice.amount")}</span>
                  <input
                    type="number" min="0.01" step="0.01" required
                    value={voiceInfo.amount}
                    onChange={(e) => setVoiceInfo({ ...voiceInfo, amount: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-foreground"
                  />
                </label>
                <label className="col-span-2">
                  <span className="text-xs text-muted-foreground">{t("voice.category")}</span>
                  <select
                    required
                    value={voiceInfo.category ?? ""}
                    onChange={(e) => setVoiceInfo({ ...voiceInfo, category: e.target.value || null })}
                    className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-foreground"
                  >
                    <option value="">{t("voice.chooseCategory")}</option>
                    {(voiceInfo.type === "income" ? incomeCategories : expenseCategories.filter((c) => c.group_key)).map((c) => (
                      <option key={c.id} value={c.name}>
                        {t(`expense.${c.name}`) === `expense.${c.name}` ? c.name : t(`expense.${c.name}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="col-span-2">
                  <span className="text-xs text-muted-foreground">{t("voice.note")}</span>
                  <input
                    type="text" maxLength={200}
                    value={voiceInfo.description}
                    onChange={(e) => setVoiceInfo({ ...voiceInfo, description: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-foreground"
                  />
                </label>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{t("voice.review")}</p>
            </section>
          )}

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
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-foreground">{t("tx.expense")}</h2>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
              >
                {t("tx.pickExpenses")}
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {selectedItems.length === 0 && (
                <p className="text-sm text-muted-foreground">{t("tx.noExpensesPicked")}</p>
              )}
              {selectedItems.map((item) => {
                const Icon = getExpenseIcon(item);
                const rows = expenses[item] ?? [""];
                return (
                <div key={item} className="block">
                  <span className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
                    <span className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-primary/10 text-primary">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      {t(`expense.${item}`)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addRow(item)}
                      className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                      aria-label={t("txlist.addMore")}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </span>
                  <div className="mt-1 space-y-2">
                    {rows.map((amt, idx) => (
                      <div key={idx} className="relative">
                        <DollarSign className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={amt}
                          onChange={(e) => setRowAmount(item, idx, e.target.value)}
                          className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-10 text-foreground outline-none focus:ring-2 focus:ring-ring"
                          placeholder="0.00"
                        />
                        {rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRow(item, idx)}
                            className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            aria-label={t("txlist.removeRow")}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                );
              })}
            </div>
          </section>

          {pickerOpen && (
            <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
              <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-card p-5 shadow-xl sm:rounded-3xl">
                <h3 className="text-base font-semibold text-foreground">{t("tx.pickTitle")}</h3>
                <div className="mt-4 space-y-5">
                  {expenseGroups.map((group) => (
                    <div key={group.key}>
                      <p className="text-sm font-bold text-foreground">{t(group.key)}</p>
                      <div className="mt-2 space-y-1">
                        {group.items.map((item) => {
                          const active = expenses[item] !== undefined;
                          const Icon = getExpenseIcon(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleItem(item)}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                                active
                                  ? "bg-primary/10 font-medium text-primary"
                                  : "text-muted-foreground hover:bg-muted"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <Icon className="h-4 w-4" />
                                {t(`expense.${item}`)}
                              </span>
                              <span
                                className={`grid h-5 w-5 place-items-center rounded-md border ${
                                  active ? "border-primary bg-primary text-primary-foreground" : "border-input"
                                }`}
                              >
                                {active ? "✓" : ""}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="mt-5 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
                >
                  {t("tx.pickDone")}
                </button>
              </div>
            </div>
          )}

          {(hasIncome || hasExpense) && (
            (() => {
              const raw = currentIncome;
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
            disabled={saving || !loaded || (!hasIncome && !hasExpense) || Boolean(voiceInfo && (spokenAmount <= 0 || !voiceInfo.category))}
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
