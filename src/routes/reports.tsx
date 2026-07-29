import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, ArrowDownRight, FileBarChart, Sparkles, Loader2 } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getTransactions, getCategories } from "@/lib/finance.functions";
import { analyzeFinances } from "@/lib/ai.functions";
import { formatCurrency } from "@/lib/utils";
import { MobileNav } from "@/components/mobile-nav";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/reports")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  head: () => ({
    meta: [
      { title: "Reportes | Finanzas Personales" },
      {
        name: "description",
        content: "Reporte mensual de ingresos, gastos y saldo por categoría.",
      },
      { property: "og:title", content: "Reportes | Finanzas Personales" },
      {
        property: "og:description",
        content: "Reporte mensual de ingresos, gastos y saldo por categoría.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportsPage,
});

type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];

function ReportsPage() {
  const { t: tr, formatMonth, language } = useLanguage();
  const [aiText, setAiText] = useState<string>("");
  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => getTransactions({ data: {} }),
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const aiMutation = useMutation({
    mutationFn: () => analyzeFinances({ data: { language } }),
    onSuccess: (res) => setAiText(res.text),
  });

  const categoriesById = new Map<string, Category>(
    (categories ?? []).map((c: Category) => [c.id, c]),
  );

  const grouped = new Map<string, Transaction[]>();
  for (const t of transactions ?? []) {
    const key = t.date.slice(0, 7);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(t);
  }
  const months = Array.from(grouped.keys()).sort((a, b) => (a < b ? 1 : -1));

  return (
    <div className="flex min-h-screen flex-col bg-background pb-24">
      <header className="safe-top bg-primary px-6 pb-6 pt-6 text-primary-foreground">
        <div className="mx-auto max-w-md">
          <h1 className="text-2xl font-bold">{tr("reports.title")}</h1>
          <p className="mt-1 text-sm opacity-90">{tr("reports.subtitle")}</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pt-6">
        <section className="mb-4 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 shadow-sm">
          <div className="flex items-start gap-3 px-4 py-4">
            <div className="rounded-xl bg-primary/15 p-2 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-foreground">
                {tr("reports.ai.title")}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {tr("reports.ai.subtitle")}
              </p>
            </div>
          </div>
          <div className="px-4 pb-4">
            <button
              type="button"
              onClick={() => aiMutation.mutate()}
              disabled={aiMutation.isPending || (transactions?.length ?? 0) === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm disabled:opacity-60"
            >
              {aiMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {tr("reports.ai.loading")}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {tr("reports.ai.run")}
                </>
              )}
            </button>
            {(transactions?.length ?? 0) === 0 && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                {tr("reports.ai.empty")}
              </p>
            )}
            {aiMutation.isError && (
              <p className="mt-2 text-center text-xs text-expense">
                {tr("reports.ai.error")}
              </p>
            )}
            {aiText && (
              <div className="mt-3 whitespace-pre-wrap rounded-xl bg-card p-3 text-sm leading-relaxed text-foreground shadow-inner">
                {aiText}
              </div>
            )}
          </div>
        </section>

        {months.length === 0 ? (
          <div className="rounded-2xl bg-card p-8 text-center shadow-sm">
            <FileBarChart className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">
              {tr("reports.empty")}
            </p>
            <Link
              to="/transactions/new"
              className="mt-4 inline-block text-sm font-medium text-primary"
            >
              {tr("reports.add")}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {months.map((month) => {
              const items = grouped.get(month) ?? [];
              const income = items.reduce(
                (s, t) => (t.type === "income" ? s + t.amount : s),
                0,
              );
              const expense = items.reduce(
                (s, t) => (t.type === "expense" ? s + t.amount : s),
                0,
              );
              const balance = income - expense;

              const byCategory = new Map<string, { name: string; total: number }>();
              for (const t of items) {
                if (t.type !== "expense") continue;
                const cat = categoriesById.get(t.category_id);
                const rawName = cat?.name ?? t.category_id;
                const name = translateExpense(rawName, tr);
                const prev = byCategory.get(t.category_id) ?? { name, total: 0 };
                prev.total += t.amount;
                byCategory.set(t.category_id, prev);
              }
              const catRows = Array.from(byCategory.values()).sort(
                (a, b) => b.total - a.total,
              );

              return (
                <section
                  key={month}
                  className="overflow-hidden rounded-2xl bg-card shadow-sm"
                >
                  <div className="border-b border-border px-4 py-3">
                    <h2 className="text-base font-semibold text-foreground">
                      {formatMonth(month)}
                    </h2>
                  </div>

                  <div className="grid grid-cols-3 gap-2 px-4 py-3">
                    <div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        {tr("reports.income")}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-income">
                        {formatCurrency(income)}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <ArrowDownRight className="h-3.5 w-3.5" />
                        {tr("reports.expense")}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-expense">
                        {formatCurrency(expense)}
                      </p>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">{tr("reports.balance")}</div>
                      <p
                        className={`mt-1 text-sm font-semibold ${
                          balance >= 0 ? "text-income" : "text-expense"
                        }`}
                      >
                        {formatCurrency(balance)}
                      </p>
                    </div>
                  </div>

                  {catRows.length > 0 && (
                    <div className="border-t border-border px-4 py-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {tr("reports.byCategory")}
                      </p>
                      <div className="mt-3 h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={catRows}
                            margin={{ top: 8, right: 8, left: 0, bottom: 40 }}
                          >
                            <XAxis
                              dataKey="name"
                              tick={{ fontSize: 10 }}
                              angle={-30}
                              textAnchor="end"
                              interval={0}
                            />
                            <YAxis tick={{ fontSize: 10 }} width={40} />
                            <Tooltip
                              formatter={(v: number) => formatCurrency(v)}
                              cursor={{ fill: "var(--muted)" }}
                            />
                            <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                              {catRows.map((_, i) => (
                                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="mt-2 h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Tooltip formatter={(v: number) => formatCurrency(v)} />
                            <Pie
                              data={catRows}
                              dataKey="total"
                              nameKey="name"
                              innerRadius={40}
                              outerRadius={75}
                              paddingAngle={2}
                            >
                              {catRows.map((_, i) => (
                                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <ul className="mt-2 space-y-1.5">
                        {catRows.map((r) => (
                          <li
                            key={r.name}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-foreground">{r.name}</span>
                            <span className="font-medium text-expense">
                              {formatCurrency(r.total)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>

      <MobileNav />
    </div>
  );
}

function translateExpense(name: string, translate: (k: string) => string): string {
  const key = `expense.${name}`;
  const val = translate(key);
  return val === key ? name : val;
}

const CHART_COLORS = [
  "#0d8a4f",
  "#1f9d6b",
  "#f59e0b",
  "#ef4444",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#64748b",
];
