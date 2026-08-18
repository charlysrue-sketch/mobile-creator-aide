import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getSnapshot, upsertSnapshot } from "@/lib/finance.functions";
import { formatYearMonth } from "@/lib/utils";
import { MobileNav } from "@/components/mobile-nav";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/budget")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: SnapshotPage,
});

type PayFrequency = "monthly" | "biweekly" | "weekly";

const FREQUENCIES: { value: PayFrequency; label: string }[] = [
  { value: "monthly", label: "Mensual" },
  { value: "biweekly", label: "Quincenal" },
  { value: "weekly", label: "Semanal" },
];

function SnapshotPage() {
  const queryClient = useQueryClient();
  const [yearMonth, setYearMonth] = useState(currentYearMonth());
  const [payFrequency, setPayFrequency] = useState<PayFrequency>("monthly");
  const [income, setIncome] = useState("");
  const [savings, setSavings] = useState("");
  const [investments, setInvestments] = useState("");
  const [debts, setDebts] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const { data: snapshot, isLoading } = useQuery({
    queryKey: ["snapshot", yearMonth],
    queryFn: () => getSnapshot({ data: { yearMonth } }),
  });

  useEffect(() => {
    setPayFrequency((snapshot?.pay_frequency as PayFrequency) ?? "monthly");
    setIncome(snapshot?.income ? String(snapshot.income) : "");
    setSavings(snapshot?.savings ? String(snapshot.savings) : "");
    setInvestments(snapshot?.investments ? String(snapshot.investments) : "");
    setDebts(snapshot?.debts ? String(snapshot.debts) : "");
  }, [snapshot, yearMonth]);

  async function handleSave() {
    setSaving(true);
    try {
      await upsertSnapshot({
        data: {
          year_month: yearMonth,
          pay_frequency: payFrequency,
          income: Number(income) || 0,
          savings: Number(savings) || 0,
          investments: Number(investments) || 0,
          debts: Number(debts) || 0,
        },
      });
      queryClient.invalidateQueries({ queryKey: ["snapshot"] });
      setSavedAt(Date.now());
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background pb-32">
      <header className="safe-top header-gradient px-6 pb-12 pt-6 text-primary-foreground">
        <div className="mx-auto max-w-md">
          <h1 className="text-2xl font-bold">Finanzas del mes</h1>
          <p className="text-sm opacity-90">Ingresos, ahorros, inversiones y deudas</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pt-5">
        <div className="flex items-center justify-between rounded-2xl bg-card p-4 shadow-sm">
          <button
            onClick={() => setYearMonth(shiftYearMonth(yearMonth, -1))}
            className="grid h-8 w-8 place-items-center rounded-full bg-muted text-foreground"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="font-semibold capitalize text-foreground">
            {formatYearMonth(yearMonth)}
          </span>
          <button
            onClick={() => setYearMonth(shiftYearMonth(yearMonth, 1))}
            className="grid h-8 w-8 place-items-center rounded-full bg-muted text-foreground"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Ingreso */}
        <section className="mt-5 rounded-2xl border border-income/40 bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-income">💰 Ingreso</h2>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Frecuencia de pago
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
            {FREQUENCIES.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setPayFrequency(f.value)}
                className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                  payFrequency === f.value
                    ? "bg-income text-white"
                    : "text-muted-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <label className="mt-4 block">
            <span className="text-sm font-medium text-income">
              {FREQUENCIES.find((f) => f.value === payFrequency)?.label}
            </span>
            <MoneyInput value={income} onChange={setIncome} />
          </label>
        </section>

        {/* Datos financieros */}
        <section className="mt-5 rounded-2xl bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">
            Datos financieros — <span className="capitalize">{formatYearMonth(yearMonth)}</span>
          </h2>

          <label className="mt-4 block">
            <span className="text-sm font-medium" style={{ color: "hsl(210 90% 60%)" }}>
              Ahorros
            </span>
            <MoneyInput value={savings} onChange={setSavings} />
          </label>

          <label className="mt-4 block">
            <span className="text-sm font-medium" style={{ color: "hsl(270 70% 65%)" }}>
              Inversiones
            </span>
            <MoneyInput value={investments} onChange={setInvestments} />
          </label>

          <label className="mt-4 block">
            <span className="text-sm font-medium" style={{ color: "hsl(30 90% 55%)" }}>
              Deudas
            </span>
            <MoneyInput value={debts} onChange={setDebts} />
          </label>
        </section>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || isLoading}
          className="mt-6 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Guardar"}
        </button>

        {savedAt && !saving && (
          <p className="mt-3 text-center text-xs text-muted-foreground">Guardado ✓</p>
        )}
      </main>

      <MobileNav />
    </div>
  );
}

function MoneyInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative mt-1">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
      <input
        type="number"
        step="0.01"
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
        className="w-full rounded-xl border border-input bg-background py-3 pl-8 pr-4 text-foreground outline-none focus:ring-2 focus:ring-ring"
      />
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
