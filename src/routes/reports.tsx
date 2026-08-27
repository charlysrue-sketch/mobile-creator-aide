import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  FileBarChart,
  Sparkles,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  TrendingDown,
  PiggyBank,
  Crown,
} from "lucide-react";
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
import { analyzeFinances, type AiAnalysis } from "@/lib/ai.functions";
import { formatCurrency } from "@/lib/utils";
import { MobileNav } from "@/components/mobile-nav";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useLanguage } from "@/hooks/use-language";
import { track, useTrackView } from "@/hooks/use-analytics";
import { LogoutButton } from "@/components/logout-button";
import { getReportsAccess } from "@/lib/billing.functions";
import { useServerFn } from "@tanstack/react-start";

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
  useTrackView("report_viewed");
  const { t: tr, formatMonth, language } = useLanguage();
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const checkAccess = useServerFn(getReportsAccess);
  const { data: access, isLoading: accessLoading } = useQuery({
    queryKey: ["reports-access"],
    queryFn: () => checkAccess(),
  });
  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => getTransactions({ data: {} }),
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const aiMutation = useMutation({
    mutationFn: async () => {
      void track("ai_analysis_used", { oncePerDay: false });
      return analyzeFinances({ data: { language } });
    },
    onSuccess: (res) => setAnalysis(res.analysis),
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

  const header = (
    <header className="safe-top header-gradient px-6 pb-12 pt-6 text-primary-foreground">
      <div className="mx-auto flex max-w-md items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{tr("reports.title")}</h1>
          <p className="mt-1 text-sm opacity-90">{tr("reports.subtitle")}</p>
        </div>
        <LogoutButton variant="dark" />
      </div>
    </header>
  );

  if (accessLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background pb-24">
        {header}
        <main className="mx-auto flex w-full max-w-md items-center justify-center px-4 pt-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </main>
        <MobileNav />
      </div>
    );
  }

  if (!access?.allowed) {
    return (
      <div className="flex min-h-screen flex-col bg-background pb-24">
        {header}
        <main className="mx-auto w-full max-w-md px-4 pt-6">
          <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
            <Crown className="mx-auto h-10 w-10 text-primary" />
            <h2 className="mt-3 text-lg font-bold">{tr("reports.locked.title")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{tr("reports.locked.body")}</p>
            <Link
              to="/subscription"
              className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
            >
              {tr("reports.locked.cta")}
            </Link>
          </div>
        </main>
        <MobileNav />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background pb-24">
      {header}


      <main className="mx-auto w-full max-w-md px-4 pt-6">
        <AiAssistantSection
          analysis={analysis}
          isPending={aiMutation.isPending}
          isError={aiMutation.isError}
          hasData={(transactions?.length ?? 0) > 0}
          onRun={() => aiMutation.mutate()}
          tr={tr}
        />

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

function AiAssistantSection({
  analysis,
  isPending,
  isError,
  hasData,
  onRun,
  tr,
}: {
  analysis: AiAnalysis | null;
  isPending: boolean;
  isError: boolean;
  hasData: boolean;
  onRun: () => void;
  tr: (k: string) => string;
}) {
  return (
    <section className="mb-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-primary/15 p-1.5 text-primary">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {tr("reports.ai.title")}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {tr("reports.ai.subtitle")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRun}
          disabled={isPending || !hasData}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-sm disabled:opacity-60"
        >
          {isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {tr("reports.ai.loading")}
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              {analysis ? tr("reports.ai.reanalyze") : tr("reports.ai.run")}
            </>
          )}
        </button>
      </div>

      {!hasData && (
        <p className="rounded-xl bg-card p-3 text-center text-xs text-muted-foreground shadow-sm">
          {tr("reports.ai.empty")}
        </p>
      )}

      {isError && (
        <p className="rounded-xl bg-card p-3 text-center text-xs text-expense shadow-sm">
          {tr("reports.ai.error")}
        </p>
      )}

      {analysis && (
        <>
          {/* Latest analysis card */}
          <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4">
            <div className="flex items-center gap-2 text-primary">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                {tr("reports.ai.latest")}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {analysis.summary}
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            <StatCard
              icon={<ArrowUpRight className="h-3 w-3" />}
              label={tr("reports.ai.avgIncome")}
              value={formatCurrency(analysis.stats.avgIncome)}
            />
            <StatCard
              icon={<TrendingDown className="h-3 w-3" />}
              label={tr("reports.ai.avgExpense")}
              value={formatCurrency(analysis.stats.avgExpense)}
            />
            <StatCard
              icon={<PiggyBank className="h-3 w-3" />}
              label={tr("reports.ai.lastSavings")}
              value={`${Math.round(analysis.stats.lastMonthSavingsPct)}%`}
            />
          </div>

          {/* Alerts */}
          {analysis.alerts.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-foreground">
                  {tr("reports.ai.alerts")}
                </h3>
              </div>
              <div className="space-y-2">
                {analysis.alerts.map((a, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-amber-500/20 bg-card p-3 shadow-sm"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {a.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {a.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Suggestions */}
          {analysis.suggestions.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  {tr("reports.ai.suggestions")}
                </h3>
              </div>
              <div className="space-y-2">
                {analysis.suggestions.map((s, i) => (
                  <div key={i} className="rounded-xl bg-card p-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {s.title}
                      </p>
                      <PriorityBadge priority={s.priority} tr={tr} />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {s.description}
                    </p>
                    {s.action && (
                      <p className="mt-2 text-xs leading-relaxed text-foreground">
                        <span className="font-semibold">
                          {tr("reports.ai.action")}
                        </span>{" "}
                        {s.action}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-card p-2.5 shadow-sm">
      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-foreground">{value}</p>
    </div>
  );
}

function PriorityBadge({
  priority,
  tr,
}: {
  priority: "high" | "medium" | "low";
  tr: (k: string) => string;
}) {
  const styles =
    priority === "high"
      ? "border-expense/40 bg-expense/15 text-expense"
      : priority === "medium"
        ? "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400"
        : "border-primary/40 bg-primary/15 text-primary";
  return (
    <span
      className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${styles}`}
    >
      {tr(`reports.ai.priority.${priority}`)}
    </span>
  );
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
