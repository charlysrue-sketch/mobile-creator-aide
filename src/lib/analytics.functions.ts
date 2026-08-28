import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const EVENT_NAMES = [
  "signup",
  "login",
  "app_opened",
  "dashboard_viewed",
  "transactions_viewed",
  "transaction_created",
  "transaction_updated",
  "income_saved",
  "expense_saved",
  "budget_updated",
  "report_viewed",
  "ai_analysis_used",
  "settings_viewed",
  "profile_updated",
  "subscription_viewed",
] as const;

export type AnalyticsEventName = (typeof EVENT_NAMES)[number];

const rangeSchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

type Rpc = {
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
};

async function callRpc<T>(supabase: unknown, fn: string, args?: Record<string, unknown>) {
  const { data, error } = await (supabase as Rpc).rpc(fn, args);
  if (error) throw new Error((error as { message?: string }).message ?? "Analytics query failed");
  return data as T;
}

/** Registra un evento de producto para el usuario autenticado (RLS: solo el propio usuario). */
export const trackEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        event_name: z.enum(EVENT_NAMES),
        properties: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("analytics_events").insert({
      user_id: context.userId,
      event_name: data.event_name,
      event_properties: data.properties ?? {},
    } as never);
    if (error) {
      console.error("[analytics] insert failed", error.message);
      return { ok: false };
    }
    return { ok: true };
  });

export const getAdminStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const isAdmin = await callRpc<boolean>(context.supabase, "has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    return { isAdmin: Boolean(isAdmin) };
  });

export type Overview = Record<string, number>;
export type DailyRow = {
  day: string;
  dau: number;
  new_users: number;
  returning_users: number;
  cumulative_users: number;
  transactions: number;
  income: number;
  expense: number;
};
export type FeatureRow = { event_name: string; users: number; events: number; pct_active: number };
export type RetentionRow = {
  cohort: string;
  users: number;
  d1: number;
  d7: number;
  d14: number;
  d30: number;
};
export type FunnelRow = { step: string; users: number; step_order: number };

export const getAnalytics = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => rangeSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Autorización: el userId proviene del bearer verificado por el middleware.
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!roleRow) throw new Error("Forbidden");

    const args = { p_from: data.from, p_to: data.to };
    const [overview, daily, features, retention, funnel] = await Promise.all([
      callRpc<Overview>(supabaseAdmin, "admin_analytics_overview", args),
      callRpc<DailyRow[]>(supabaseAdmin, "admin_analytics_daily", args),
      callRpc<FeatureRow[]>(supabaseAdmin, "admin_analytics_features", args),
      callRpc<RetentionRow[]>(supabaseAdmin, "admin_analytics_retention"),
      callRpc<FunnelRow[]>(supabaseAdmin, "admin_analytics_funnel"),
    ]);


    return {
      overview: overview ?? {},
      daily: daily ?? [],
      features: features ?? [],
      retention: retention ?? [],
      funnel: funnel ?? [],
      generated_at: new Date().toISOString(),
    };
  });
