import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { formatCurrency } from "@/lib/utils";
import { useLanguage } from "@/hooks/use-language";
import type { Database } from "@/integrations/supabase/types";

type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];

type SpendingCategory = {
  name: string;
  amount: number;
  health: "normal" | "moderate" | "over-limit";
  history: number[];
  maxHistory: number;
};

const RECENT_MONTHS = 6;

function getHealthKey(amount: number, income: number): SpendingCategory["health"] {
  if (income <= 0) return amount > 0 ? "over-limit" : "normal";
  const ratio = amount / income;
  if (ratio > 0.4) return "over-limit";
  if (ratio > 0.2) return "moderate";
  return "normal";
}

function healthLabel(health: SpendingCategory["health"], t: (key: string) => string) {
  if (health === "over-limit") return t("dashboard.spendingOverLimit");
  if (health === "moderate") return t("dashboard.spendingModerate");
  return t("dashboard.spendingNormal");
}

function healthClasses(health: SpendingCategory["health"]) {
  switch (health) {
    case "over-limit":
      return {
        card: "bg-health-over-limit/10 border-health-over-limit/20",
        text: "text-health-over-limit",
        bar: "bg-health-over-limit",
      };
    case "moderate":
      return {
        card: "bg-health-moderate/10 border-health-moderate/20",
        text: "text-health-moderate",
        bar: "bg-health-moderate",
      };
    default:
      return {
        card: "bg-health-normal/10 border-health-normal/20",
        text: "text-health-normal",
        bar: "bg-health-normal",
      };
  }
}

function yearMonthBuckets(transactions: Transaction[]) {
  const buckets = new Map<string, Map<string, number>>();
  for (const tx of transactions) {
    if (tx.type !== "expense" || tx.amount <= 0) continue;
    const ym = tx.date.slice(0, 7);
    if (!buckets.has(ym)) buckets.set(ym, new Map());
    const catMap = buckets.get(ym)!;
    catMap.set(tx.category_id, (catMap.get(tx.category_id) ?? 0) + tx.amount);
  }
  return buckets;
}

function lastMonths(count: number): string[] {
  const now = new Date();
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return months;
}

export function MonthlySpendingLevel({
  transactions,
  categories,
  income,
}: {
  transactions: Transaction[];
  categories: Category[];
  income: number;
}) {
  const { t } = useLanguage();

  const translateLabel = (categoryName?: string) => {
    if (!categoryName) return t("reports.noCategory");
    const translated = t(`expense.${categoryName}`);
    return translated === `expense.${categoryName}` ? categoryName : translated;
  };

  const items = useMemo<SpendingCategory[]>(() => {
    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const buckets = yearMonthBuckets(transactions);
    const months = lastMonths(RECENT_MONTHS);
    const currentMonth = months[months.length - 1];

    const currentByCategory = new Map<string, number>();
    const currentBucket = buckets.get(currentMonth);
    if (currentBucket) {
      for (const [catId, amount] of currentBucket) {
        currentByCategory.set(catId, amount);
      }
    }

    const ranked = [...currentByCategory.entries()]
      .map(([catId, amount]) => {
        const name = translateLabel(catMap.get(catId));
        const health = getHealthKey(amount, income);
        const history = months.map((m) => buckets.get(m)?.get(catId) ?? 0);
        const maxHistory = Math.max(...history, 1);
        return { name, amount, health, history, maxHistory };
      })
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);

    return ranked;
  }, [transactions, categories, income, t]);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-md px-4 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">
          {t("dashboard.spendingTitle")}
        </h2>
        <Link
          to="/reports"
          className="flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {t("dashboard.spendingMore")}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
        {items.map((item) => {
          const styles = healthClasses(item.health);
          return (
            <div
              key={item.name}
              className={`flex w-36 shrink-0 flex-col justify-between rounded-2xl border p-4 ${styles.card}`}
            >
              <div>
                <p className="text-sm font-medium text-foreground">{item.name}</p>
                <div className="mt-3 flex h-10 items-end gap-0.5">
                  {item.history.map((value, idx) => {
                    const height = Math.max(12, Math.round((value / item.maxHistory) * 100));
                    return (
                      <div
                        key={idx}
                        className={`w-full rounded-sm ${styles.bar} opacity-80`}
                        style={{ height: `${height}%`, opacity: 0.4 + (height / 200) }}
                        aria-hidden="true"
                      />
                    );
                  })}
                </div>
              </div>
              <div className="mt-3">
                <p className="text-lg font-bold tracking-tight text-foreground">
                  {formatCurrency(item.amount)}
                </p>
                <p className={`text-xs font-bold uppercase tracking-wide ${styles.text}`}>
                  {healthLabel(item.health, t)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
