import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Calendar, DollarSign, Tag, FileText } from "lucide-react";
import { createTransaction, getCategories } from "@/lib/finance.functions";
import { MobileNav } from "@/components/mobile-nav";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/transactions/new")({
  component: NewTransactionPage,
});

type Category = Database["public"]["Tables"]["categories"]["Row"];

type IncomeFrequency = "weekly" | "biweekly" | "monthly";
const FREQUENCIES: { value: IncomeFrequency; label: string }[] = [
  { value: "weekly", label: "Semanal" },
  { value: "biweekly", label: "Quincenal" },
  { value: "monthly", label: "Mensual" },
];

function NewTransactionPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [type, setType] = useState<"income" | "expense">("expense");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [frequency, setFrequency] = useState<IncomeFrequency>("monthly");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  const filteredCategories = (categories ?? []).filter((c) => c.type === type);
  const effectiveCategoryId =
    type === "income" ? (filteredCategories[0]?.id ?? "") : categoryId;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const freqLabel = FREQUENCIES.find((f) => f.value === frequency)?.label;
      const finalDescription =
        type === "income"
          ? `[${freqLabel}]${description ? ` ${description}` : ""}`
          : description || null;
      await createTransaction({
        data: {
          category_id: effectiveCategoryId,
          type,
          amount: Number(amount),
          description: finalDescription,
          date: type === "income" ? new Date().toISOString().split("T")[0] : date,
        },
      });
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
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-card p-2 shadow-sm">
            <button
              type="button"
              onClick={() => setType("income")}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                type === "income" ? "bg-income text-white" : "text-muted-foreground"
              }`}
            >
              Ingreso
            </button>
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                type === "expense" ? "bg-expense text-white" : "text-muted-foreground"
              }`}
            >
              Gasto
            </button>
          </div>

          {type === "income" && (
            <div className="mt-4">
              <span className="text-sm font-medium text-foreground">Frecuencia del ingreso</span>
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
          )}

          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-foreground">Monto</span>
              <div className="relative mt-1">
                <DollarSign className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-foreground outline-none focus:ring-2 focus:ring-ring"
                  placeholder="0.00"
                />
              </div>
            </label>

            {type === "income" && Number(amount) > 0 && (
              <div className="rounded-xl border border-income/30 bg-income/5 p-4">
                <p className="text-sm font-semibold text-foreground">Sugerencia</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Basado en tu ingreso, te sugerimos destinar:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-card p-3 shadow-sm">
                    <p className="text-xs font-medium text-muted-foreground">10% a Ahorro</p>
                    <p className="mt-1 text-lg font-bold" style={{ color: "hsl(210 90% 60%)" }}>
                      ${(Number(amount) * 0.1).toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-card p-3 shadow-sm">
                    <p className="text-xs font-medium text-muted-foreground">20% a Inversión</p>
                    <p className="mt-1 text-lg font-bold" style={{ color: "hsl(270 70% 65%)" }}>
                      ${(Number(amount) * 0.2).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {type === "expense" && (
            <label className="block">
              <span className="text-sm font-medium text-foreground">Categoría</span>
              <div className="relative mt-1">
                <Tag className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-foreground outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Selecciona una categoría</option>
                  {filteredCategories.map((c: Category) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            )}

            {type === "expense" && (
            <label className="block">
              <span className="text-sm font-medium text-foreground">Fecha</span>
              <div className="relative mt-1">
                <Calendar className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-foreground outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </label>
            )}

            {type === "expense" && (
            <label className="block">
              <span className="text-sm font-medium text-foreground">Descripción (opcional)</span>
              <div className="relative mt-1">
                <FileText className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  maxLength={200}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-foreground outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Ej. Cena de negocios"
                />
              </div>
            </label>
            )}
          </div>

          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

          <button
            type="submit"
            disabled={saving || !effectiveCategoryId}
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
