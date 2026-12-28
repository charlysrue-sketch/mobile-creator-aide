import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runFinanceAnalysis } from "./ai-analysis.server";

const inputSchema = z.object({
  language: z.enum(["es", "en"]).default("es"),
});

export type AiAnalysis = {
  summary: string;
  stats: {
    avgIncome: number;
    avgExpense: number;
    lastMonthSavingsPct: number;
  };
  alerts: { title: string; description: string }[];
  suggestions: {
    title: string;
    description: string;
    action: string;
    priority: "high" | "medium" | "low";
  }[];
};

export const analyzeFinances = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    return runFinanceAnalysis(context.supabase, context.userId, data.language);
  });