import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, ArrowUpRight, ArrowDownRight, Wallet, TrendingUp } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getTransactions, getCategories } from "@/lib/finance.functions";
import { formatCurrency } from "@/lib/utils";
import { MobileNav } from "@/components/mobile-nav";
import { VoiceEntryButton } from "@/components/voice-entry";
import { MonthlySpendingLevel } from "@/components/monthly-spending-level";
import { LogoutButton } from "@/components/logout-button";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useLanguage } from "@/hooks/use-language";
import { useTrackView } from "@/hooks/use-analytics";
import { getExpenseIcon } from "@/lib/expense-icons";
import type { LucideIcon } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [
    { title: "Cresia — Dashboard" },
    { name: "description", content: "Your monthly balance, spending and recent activity in Cresia." },
    { property: "og:title", content: "Cresia — Dashboard" },
    { property: "og:description", content: "Your monthly balance, spending and recent activity in Cresia." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: DashboardPage,
});

type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];

function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  useTrackView("dashboard_viewed");
  const translateLabel = (description: string | null, categoryName?: string) => {
    if (description === "Ingreso" || description === "Income") return t("tx.income");
    const key = description || categoryName;
    if (!key) return "—";
    const translated = t(`expense.${key}`);
    return translated === `expense.${key}` ? key : translated;
  };
  function getTransactionIcon(type: string, description: string | null, categoryName?: string): LucideIcon {
    if (type === "income") return TrendingUp;
    return getExpenseIcon(categoryName || description || "");
  }
  const yearMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user!.id)
        .maybeSingle();
      return data;
    },
  });

  const displayName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    t("dashboard.defaultUser");

  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => getTransactions({ data: {} }),
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const currentTransactions = (transactions ?? []).filter((t) => t.date.startsWith(yearMonth));

  const income = currentTransactions.reduce(
    (sum: number, t: Transaction) => (t.type === "income" ? sum + t.amount : sum),
    0,
  );
  const expense = currentTransactions.reduce(
    (sum: number, t: Transaction) => (t.type === "expense" ? sum + t.amount : sum),
    0,
  );
  const balance = income - expense;
  const healthPct = income > 0 ? Math.max(0, Math.min(100, Math.round((balance / income) * 100))) : 0;

  const recentTransactions = currentTransactions.slice(0, 5);

  return (
    <div className="flex min-h-screen flex-col page-fade pb-24">
      <header className="safe-top header-gradient px-6 pb-14 pt-6 text-primary-foreground">
        <div className="mx-auto max-w-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm opacity-90">{t("dashboard.hello")}</p>
              <h1 className="text-lg font-semibold">{displayName}</h1>
            </div>
            <LogoutButton variant="dark" />
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm opacity-90">{t("dashboard.balance")}</p>
              <p className="text-4xl font-bold tracking-tight">{formatCurrency(balance)}</p>
            </div>
            <div className="w-36 shrink-0">
              <p className="text-sm font-semibold opacity-90">{t("dashboard.health")}</p>
              <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/15 p-2 backdrop-blur-sm">
                <div
                  className="h-4 flex-1 overflow-hidden rounded-md bg-white/25"
                  role="progressbar"
                  aria-valuenow={healthPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={t("dashboard.health")}
                >
                  <div
                    className="h-full rounded-md bg-primary-foreground transition-all"
                    style={{ width: `${healthPct}%` }}
                  />
                </div>
                <span className="text-sm font-semibold tabular-nums">{healthPct}%</span>
              </div>
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <div className="flex-1 rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-1 text-sm opacity-90">
                <ArrowUpRight className="h-4 w-4" />
                {t("dashboard.income")}
              </div>
              <p className="mt-1 text-lg font-semibold">{formatCurrency(income)}</p>
            </div>
            <div className="flex-1 rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-1 text-sm opacity-90">
                <ArrowDownRight className="h-4 w-4" />
                {t("dashboard.expense")}
              </div>
              <p className="mt-1 text-lg font-semibold">{formatCurrency(expense)}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md">
        <MonthlySpendingLevel
          transactions={transactions ?? []}
          categories={categories ?? []}
          income={income}
        />

        <div className="px-4 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">{t("dashboard.recent")}</h2>
            <Link to="/transactions" className="text-sm font-medium text-primary">
              {t("dashboard.seeAll")}
            </Link>
          </div>

          <div className="mt-3 space-y-3">
            {recentTransactions.length === 0 ? (
              <EmptyState />
            ) : (
              recentTransactions.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-2xl bg-card p-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      {(() => {
                        const categoryName = categories?.find((c: Category) => c.id === t.category_id)?.name;
                        const Icon = getTransactionIcon(t.type, t.description, categoryName);
                        return <Icon className="h-5 w-5" />;
                      })()}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {translateLabel(
                          t.description,
                          categories?.find((c: Category) => c.id === t.category_id)?.name,
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{t.date}</p>
                    </div>
                  </div>
                  <p
                    className={`font-semibold ${t.type === "income" ? "text-income" : "text-expense"}`}
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatCurrency(t.amount)}
                  </p>
                </div>
              ))
            )}
          </div>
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
}

function EmptyState() {
  const { t } = useLanguage();
  return (
    <div className="rounded-2xl bg-card p-8 text-center shadow-sm">
      <Wallet className="mx-auto h-10 w-10 text-muted-foreground" />
      <p className="mt-3 text-sm text-muted-foreground">{t("dashboard.empty")}</p>
      <Link to="/transactions/new" className="mt-4 inline-block text-sm font-medium text-primary">
        {t("dashboard.addFirst")}
      </Link>
    </div>
  );
}
