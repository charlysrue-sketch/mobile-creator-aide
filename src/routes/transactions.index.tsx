import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2, ArrowUpRight, ArrowDownRight, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useState } from "react";
import { getTransactions, getCategories, deleteTransaction, updateTransaction } from "@/lib/finance.functions";
import { formatCurrency } from "@/lib/utils";
import { MobileNav } from "@/components/mobile-nav";
import { VoiceEntryButton } from "@/components/voice-entry";
import type { Database } from "@/integrations/supabase/types";
import { useLanguage } from "@/hooks/use-language";
import { useTrackView } from "@/hooks/use-analytics";

export const Route = createFileRoute("/transactions/")({
  head: () => ({ meta: [
    { title: "Cresia — Activity" },
    { name: "description", content: "Review and manage your monthly income and expenses in Cresia." },
    { property: "og:title", content: "Cresia — Activity" },
    { property: "og:description", content: "Review and manage your monthly income and expenses in Cresia." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: TransactionsListPage,
});

type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];

function TransactionsListPage() {
  const { t, formatMonth } = useLanguage();
  const navigate = useNavigate();
  useTrackView("transactions_viewed");
  const translateLabel = (description: string | null, categoryName?: string) => {
    if (description === "Ingreso" || description === "Income") return t("tx.income");
    const key = description || categoryName;
    if (!key) return "—";
    const translated = t(`expense.${key}`);
    return translated === `expense.${key}` ? key : translated;
  };
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const now = new Date();
  const [yearMonth, setYearMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
  );

  function shiftMonth(delta: number) {
    const [y, m] = yearMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setYearMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  const { data: transactions, refetch } = useQuery({
    queryKey: ["transactions", yearMonth],
    queryFn: () => getTransactions({ data: { yearMonth } }),
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const filtered = (transactions ?? []).filter((t) =>
    filter === "all" ? true : t.type === filter,
  );

  async function handleDelete(id: string) {
    await deleteTransaction({ data: id });
    refetch();
  }

  async function handleEdit(t: Transaction) {
    const raw = window.prompt(txListLabel("newAmount"), String(t.amount));
    if (raw === null) return;
    const amount = Number(raw.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) return;
    await updateTransaction({ data: { id: t.id, amount } });
    refetch();
  }
  function txListLabel(key: "newAmount") {
    return t(`txlist.${key}`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background pb-24">
      <main className="mx-auto w-full max-w-md px-4 pt-5">
        <div className="flex items-center justify-between rounded-2xl bg-card p-2 shadow-sm">
          <button
            onClick={() => shiftMonth(-1)}
            className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            aria-label={t("txlist.prev")}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="text-sm font-semibold capitalize text-foreground">
            {formatMonth(yearMonth)}
          </p>
          <button
            onClick={() => shiftMonth(1)}
            className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            aria-label={t("txlist.next")}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-2">
          {(
            [
              ["all", t("txlist.all")],
              ["income", t("txlist.income")],
              ["expense", t("txlist.expense")],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                filter === key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {t("txlist.empty")}
            </p>
          ) : (
            filtered.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-2xl bg-card p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${t.type === "income" ? "bg-income/10 text-income" : "bg-expense/10 text-expense"}`}
                  >
                    {t.type === "income" ? (
                      <ArrowUpRight className="h-5 w-5" />
                    ) : (
                      <ArrowDownRight className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {translateLabel(
                        t.description,
                        categories?.find((c: Category) => c.id === t.category_id)?.name,
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{t.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <p
                    className={`font-semibold ${t.type === "income" ? "text-income" : "text-expense"}`}
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatCurrency(t.amount)}
                  </p>
                  <button
                    onClick={() => {
                      const catName = categories?.find((c: Category) => c.id === t.category_id)?.name;
                      if (catName) {
                        navigate({ to: "/transactions/new", search: { cat: catName } });
                      }
                    }}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-income/10 hover:text-income"
                    aria-label={txListLabel2("addMore")}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleEdit(t)}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                    aria-label={txListLabel2("edit")}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label={txListLabel2("delete")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      <Link
        to="/transactions/new"
        aria-label={t("dashboard.addNew")}
        className="fixed bottom-24 right-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30"
      >
        <Plus className="h-7 w-7" />
      </Link>

      <VoiceEntryButton />

      <MobileNav />
    </div>
  );
  function txListLabel2(k: "edit" | "delete" | "addMore") {
    return t(`txlist.${k}`);
  }
}
