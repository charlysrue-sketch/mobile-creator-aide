import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ShieldAlert,
  RefreshCw,
  Download,
  Users,
  Activity,
  CalendarDays,
  Receipt,
  ArrowLeft,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getAnalytics, getAdminStatus, type DailyRow } from "@/lib/analytics.functions";
import { LogoutButton } from "@/components/logout-button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/admin/analytics")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  head: () => ({
    meta: [
      { title: "Admin Analytics | Finanzas Personales" },
      {
        name: "description",
        content:
          "Panel de administración con métricas agregadas de usuarios, actividad, retención y uso de la app.",
      },
      { property: "og:title", content: "Admin Analytics | Finanzas Personales" },
      {
        property: "og:description",
        content: "Métricas agregadas de usuarios, actividad, retención y transacciones.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminAnalyticsPage,
});

const PRESETS = [
  { key: "today", label: "Hoy", days: 0 },
  { key: "7", label: "7 días", days: 6 },
  { key: "30", label: "30 días", days: 29 },
  { key: "90", label: "90 días", days: 89 },
] as const;

function isoDay(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

function pctChange(current: number, previous: number): number | null {
  if (!previous) return current > 0 ? 100 : null;
  return ((current - previous) / previous) * 100;
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted-foreground">Sin comparación</span>;
  const up = value >= 0;
  return (
    <span className={`text-xs font-medium ${up ? "text-primary" : "text-destructive"}`}>
      {up ? "+" : ""}
      {value.toFixed(1)}% vs período anterior
    </span>
  );
}

function MetricCard({
  label,
  value,
  delta,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  delta?: number | null;
  icon?: typeof Users;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        {Icon ? <Icon className="h-4 w-4 text-primary" /> : null}
      </div>
      <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
      {delta !== undefined ? <Delta value={delta} /> : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">{children}</div>
  );
}

const FEATURE_LABELS: Record<string, string> = {
  app_opened: "App abierta",
  login: "Inicio de sesión",
  signup: "Registro",
  dashboard_viewed: "Dashboard",
  transactions_viewed: "Movimientos",
  transaction_created: "Crear transacción",
  transaction_updated: "Editar transacción",
  income_saved: "Guardar ingreso",
  expense_saved: "Guardar gasto",
  budget_updated: "Presupuesto / finanzas del mes",
  report_viewed: "Reportes",
  ai_analysis_used: "Asistente IA",
  settings_viewed: "Ajustes",
  profile_updated: "Actualizar perfil",
  subscription_viewed: "Suscripción",
};

const FUNNEL_LABELS: Record<string, string> = {
  signup: "Registro",
  login: "Primer inicio de sesión",
  dashboard_viewed: "Primera visita al dashboard",
  first_transaction: "Primera transacción",
  second_visit: "Segunda visita",
  active_user: "Usuario activo (30d)",
};

function AdminAnalyticsPage() {
  const [preset, setPreset] = useState<string>("30");
  const [from, setFrom] = useState(isoDay(29));
  const [to, setTo] = useState(isoDay(0));

  const { data: adminStatus, isLoading: checkingAdmin } = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => getAdminStatus(),
  });

  const isAdmin = adminStatus?.isAdmin === true;

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
    dataUpdatedAt,
  } = useQuery({
    queryKey: ["admin-analytics", from, to],
    enabled: isAdmin,
    queryFn: () => getAnalytics({ data: { from, to } }),
  });

  function applyPreset(key: string, days: number) {
    setPreset(key);
    setFrom(isoDay(days));
    setTo(isoDay(0));
  }

  const daily = (data?.daily ?? []) as DailyRow[];
  const o = data?.overview ?? {};
  const num = (k: string) => Number(o[k] ?? 0);

  const chartData = useMemo(
    () =>
      daily.map((d) => ({
        ...d,
        day: String(d.day).slice(5),
        dau: Number(d.dau),
        new_users: Number(d.new_users),
        returning_users: Number(d.returning_users),
        cumulative_users: Number(d.cumulative_users),
        transactions: Number(d.transactions),
        income: Number(d.income),
        expense: Number(d.expense),
      })),
    [daily],
  );

  function exportCsv() {
    if (!data) return;
    const lines: string[] = [];
    lines.push("Métrica,Valor");
    Object.entries(o).forEach(([k, v]) => lines.push(`${k},${v}`));
    lines.push("");
    lines.push("Fecha,DAU,Nuevos,Recurrentes,Usuarios acumulados,Transacciones,Ingresos,Gastos");
    daily.forEach((d) =>
      lines.push(
        [d.day, d.dau, d.new_users, d.returning_users, d.cumulative_users, d.transactions, d.income, d.expense].join(","),
      ),
    );
    lines.push("");
    lines.push("Funcionalidad,Usuarios,Eventos,% usuarios activos");
    (data.features ?? []).forEach((f) =>
      lines.push([f.event_name, f.users, f.events, f.pct_active].join(",")),
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics_${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (checkingAdmin) {
    return (
      <div className="min-h-screen bg-background p-6">
        <Skeleton className="h-8 w-48" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="mt-4 text-lg font-semibold text-foreground">Acceso denegado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Esta sección es exclusiva para administradores.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  const empty = !isLoading && num("total_events") === 0;

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="header-gradient px-4 pb-8 pt-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="rounded-full p-2 text-foreground/70 hover:bg-black/5">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">Admin · Analytics</h1>
              <p className="text-xs text-muted-foreground">
                Métricas agregadas del producto — sin datos personales
              </p>
            </div>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto -mt-4 max-w-6xl px-4">
        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3 shadow-sm">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => applyPreset(p.key, p.days)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                preset === p.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {p.label}
            </button>
          ))}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setPreset("custom");
                setFrom(e.target.value);
              }}
              className="rounded-md border border-input bg-background px-2 py-1 text-xs"
            />
            <span className="text-xs text-muted-foreground">→</span>
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setPreset("custom");
                setTo(e.target.value);
              }}
              className="rounded-md border border-input bg-background px-2 py-1 text-xs"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {dataUpdatedAt ? `Actualizado ${new Date(dataUpdatedAt).toLocaleTimeString()}` : "—"}
            </span>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
              Actualizar datos
            </button>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1 rounded-md border border-input px-3 py-1.5 text-xs font-medium text-foreground"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
        </div>

        {error ? (
          <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            No se pudieron cargar las métricas: {(error as Error).message}
          </div>
        ) : null}

        {isLoading ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : (
          <>
            {/* RESUMEN */}
            <Section title="Resumen">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  label="Usuarios"
                  value={num("total_users")}
                  delta={pctChange(num("total_users"), num("total_users_prev"))}
                  icon={Users}
                />
                <MetricCard
                  label="Activos hoy"
                  value={num("dau")}
                  delta={pctChange(num("dau"), num("dau_prev"))}
                  icon={Activity}
                />
                <MetricCard
                  label="WAU"
                  value={num("wau")}
                  delta={pctChange(num("wau"), num("wau_prev"))}
                  icon={CalendarDays}
                />
                <MetricCard
                  label="MAU"
                  value={num("mau")}
                  delta={pctChange(num("mau"), num("mau_prev"))}
                  icon={CalendarDays}
                />
                <MetricCard
                  label="Nuevos (7d)"
                  value={num("new_users_7")}
                  delta={pctChange(num("new_users_7"), num("new_users_prev_7"))}
                />
                <MetricCard
                  label="Nuevos (30d)"
                  value={num("new_users_30")}
                  delta={pctChange(num("new_users_30"), num("new_users_prev_30"))}
                />
                <MetricCard
                  label="Transacciones"
                  value={num("total_transactions")}
                  icon={Receipt}
                />
                <MetricCard
                  label="Transacciones (30d)"
                  value={num("transactions_30")}
                  delta={pctChange(num("transactions_30"), num("transactions_prev_30"))}
                />
              </div>
              {empty ? (
                <p className="mt-3 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
                  Datos insuficientes: aún no se han registrado eventos de actividad. Las métricas de
                  DAU/WAU/MAU, retención y funcionalidades se llenarán conforme los usuarios usen la app.
                </p>
              ) : null}
            </Section>

            {/* CRECIMIENTO */}
            <Section title="Crecimiento">
              <Panel>
                <p className="mb-3 text-sm font-semibold text-foreground">
                  Usuarios registrados, activos y nuevos
                </p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="day" fontSize={11} />
                      <YAxis fontSize={11} allowDecimals={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="cumulative_users" name="Registrados" stroke="hsl(var(--primary))" dot={false} strokeWidth={2} />
                      <Line type="monotone" dataKey="dau" name="Activos" stroke="#0ea5e9" dot={false} strokeWidth={2} />
                      <Line type="monotone" dataKey="new_users" name="Nuevos" stroke="#f59e0b" dot={false} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </Section>

            {/* ACTIVIDAD */}
            <Section title="Actividad">
              <div className="grid gap-3 lg:grid-cols-3">
                <Panel>
                  <p className="mb-3 text-sm font-semibold text-foreground">Usuarios activos por día</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="day" fontSize={11} />
                        <YAxis fontSize={11} allowDecimals={false} />
                        <Tooltip />
                        <Area type="monotone" dataKey="new_users" name="Nuevos" stackId="1" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.3} />
                        <Area type="monotone" dataKey="returning_users" name="Recurrentes" stackId="1" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
                <Panel>
                  <p className="mb-3 text-sm font-semibold text-foreground">Frecuencia de uso</p>
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-border">
                      <tr><td className="py-2 text-muted-foreground">DAU</td><td className="py-2 text-right font-semibold">{num("dau")}</td></tr>
                      <tr><td className="py-2 text-muted-foreground">WAU</td><td className="py-2 text-right font-semibold">{num("wau")}</td></tr>
                      <tr><td className="py-2 text-muted-foreground">MAU</td><td className="py-2 text-right font-semibold">{num("mau")}</td></tr>
                      <tr>
                        <td className="py-2 text-muted-foreground">DAU / MAU</td>
                        <td className="py-2 text-right font-semibold">
                          {num("mau") ? `${((num("dau") / num("mau")) * 100).toFixed(1)}%` : "—"}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 text-muted-foreground">WAU / MAU</td>
                        <td className="py-2 text-right font-semibold">
                          {num("mau") ? `${((num("wau") / num("mau")) * 100).toFixed(1)}%` : "—"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </Panel>
                <Panel>
                  <p className="mb-3 text-sm font-semibold text-foreground">Crecimiento de usuarios</p>
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-border">
                      <tr><td className="py-2 text-muted-foreground">Total</td><td className="py-2 text-right font-semibold">{num("total_users")}</td></tr>
                      <tr><td className="py-2 text-muted-foreground">Nuevos hoy</td><td className="py-2 text-right font-semibold">{num("new_users_today")}</td></tr>
                      <tr><td className="py-2 text-muted-foreground">Últimos 7 días</td><td className="py-2 text-right font-semibold">{num("new_users_7")}</td></tr>
                      <tr><td className="py-2 text-muted-foreground">Últimos 30 días</td><td className="py-2 text-right font-semibold">{num("new_users_30")}</td></tr>
                      <tr>
                        <td className="py-2 text-muted-foreground">Crecimiento 30d</td>
                        <td className="py-2 text-right font-semibold">
                          {(() => {
                            const p = pctChange(num("new_users_30"), num("new_users_prev_30"));
                            return p === null ? "—" : `${p >= 0 ? "+" : ""}${p.toFixed(1)}%`;
                          })()}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </Panel>
              </div>
            </Section>

            {/* RETENCION */}
            <Section title="Retención (cohortes)">
              <Panel>
                {data?.retention?.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase text-muted-foreground">
                          <th className="py-2">Cohorte</th>
                          <th className="py-2">Usuarios</th>
                          <th className="py-2">D1</th>
                          <th className="py-2">D7</th>
                          <th className="py-2">D14</th>
                          <th className="py-2">D30</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.retention.map((r) => {
                          const p = (n: number) =>
                            r.users ? `${((Number(n) / Number(r.users)) * 100).toFixed(0)}%` : "—";
                          return (
                            <tr key={String(r.cohort)}>
                              <td className="py-2">{String(r.cohort)}</td>
                              <td className="py-2">{r.users}</td>
                              <td className="py-2">{p(r.d1)}</td>
                              <td className="py-2">{p(r.d7)}</td>
                              <td className="py-2">{p(r.d14)}</td>
                              <td className="py-2">{p(r.d30)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Datos insuficientes.</p>
                )}
              </Panel>
            </Section>

            {/* PRODUCTO */}
            <Section title="Producto">
              <div className="grid gap-3 lg:grid-cols-2">
                <Panel>
                  <p className="mb-3 text-sm font-semibold text-foreground">Funcionalidades más utilizadas</p>
                  {data?.features?.length ? (
                    <ul className="space-y-2">
                      {data.features.map((f, i) => (
                        <li key={f.event_name} className="flex items-center justify-between gap-3">
                          <span className="text-sm text-foreground">
                            {i + 1}. {FEATURE_LABELS[f.event_name] ?? f.event_name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {f.users} usuarios · {f.events} eventos · {Number(f.pct_active)}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Datos insuficientes.</p>
                  )}
                </Panel>
                <Panel>
                  <p className="mb-3 text-sm font-semibold text-foreground">Funnel de activación</p>
                  {data?.funnel?.length ? (
                    <ul className="space-y-2">
                      {data.funnel.map((s, i) => {
                        const first = Number(data.funnel[0]?.users ?? 0);
                        const prev = Number(data.funnel[i - 1]?.users ?? 0);
                        const users = Number(s.users);
                        return (
                          <li key={s.step}>
                            <div className="flex items-center justify-between text-sm">
                              <span>{FUNNEL_LABELS[s.step] ?? s.step}</span>
                              <span className="font-semibold">
                                {users}
                                <span className="ml-2 text-xs font-normal text-muted-foreground">
                                  {first ? `${((users / first) * 100).toFixed(0)}% total` : ""}
                                  {i > 0 && prev ? ` · ${((users / prev) * 100).toFixed(0)}% paso` : ""}
                                </span>
                              </span>
                            </div>
                            <div className="mt-1 h-2 w-full rounded-full bg-muted">
                              <div
                                className="h-2 rounded-full bg-primary"
                                style={{ width: `${first ? Math.min((users / first) * 100, 100) : 0}%` }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Datos insuficientes.</p>
                  )}
                </Panel>
              </div>
            </Section>

            {/* FINANZAS */}
            <Section title="Finanzas (agregado)">
              <div className="grid gap-3 lg:grid-cols-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:col-span-1">
                  <MetricCard label="Total transacciones" value={num("total_transactions")} />
                  <MetricCard label="Hoy" value={num("transactions_today")} />
                  <MetricCard label="Últimos 7 días" value={num("transactions_7")} />
                  <MetricCard label="Últimos 30 días" value={num("transactions_30")} />
                  <MetricCard
                    label="Usuarios con transacciones"
                    value={num("users_with_transactions")}
                  />
                  <MetricCard
                    label="Prom. por usuario"
                    value={
                      num("total_users")
                        ? (num("total_transactions") / num("total_users")).toFixed(1)
                        : "—"
                    }
                  />
                  <MetricCard
                    label="Prom. por usuario activo"
                    value={num("mau") ? (num("transactions_30") / num("mau")).toFixed(1) : "—"}
                  />
                </div>
                <div className="lg:col-span-2">
                  <Panel>
                    <p className="mb-3 text-sm font-semibold text-foreground">Transacciones por día</p>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="day" fontSize={11} />
                          <YAxis fontSize={11} allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="transactions" name="Transacciones" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Panel>
                </div>
              </div>
            </Section>
          </>
        )}
      </main>
    </div>
  );
}
