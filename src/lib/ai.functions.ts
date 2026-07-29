import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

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
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");

    const [{ data: txs }, { data: cats }, { data: snaps }] = await Promise.all([
      context.supabase
        .from("transactions")
        .select("type, amount, date, category_id, description")
        .eq("user_id", context.userId)
        .order("date", { ascending: false })
        .limit(500),
      context.supabase.from("categories").select("id, name, type"),
      context.supabase
        .from("monthly_snapshots")
        .select("*")
        .eq("user_id", context.userId)
        .order("year_month", { ascending: false })
        .limit(6),
    ]);

    const catMap = new Map((cats ?? []).map((c) => [c.id, c.name]));
    const monthly: Record<
      string,
      { income: number; expense: number; byCategory: Record<string, number> }
    > = {};
    for (const t of txs ?? []) {
      const ym = t.date.slice(0, 7);
      const m = (monthly[ym] ??= { income: 0, expense: 0, byCategory: {} });
      const amt = Number(t.amount);
      if (t.type === "income") m.income += amt;
      else {
        m.expense += amt;
        const cname = catMap.get(t.category_id) ?? "Otros";
        m.byCategory[cname] = (m.byCategory[cname] ?? 0) + amt;
      }
    }

    const lang = data.language;
    const system =
      lang === "es"
        ? `Eres un asesor financiero personal experto y cercano. Analiza los datos del usuario y responde SIEMPRE en español devolviendo ÚNICAMENTE un JSON válido con esta forma exacta:
{
  "summary": string (2-3 frases breves, tono claro y motivador),
  "stats": { "avgIncome": number, "avgExpense": number, "lastMonthSavingsPct": number (0-100) },
  "alerts": [ { "title": string, "description": string } ] (2-4 items),
  "suggestions": [ { "title": string, "description": string, "action": string, "priority": "high" | "medium" | "low" } ] (3-5 items)
}
No incluyas texto fuera del JSON, ni bloques de código. Usa cifras concretas basadas en los datos. No inventes datos.`
        : `You are an expert, friendly personal finance advisor. Analyze the user's data and ALWAYS reply in English by returning ONLY a valid JSON object with this exact shape:
{
  "summary": string (2-3 short sentences, clear and encouraging),
  "stats": { "avgIncome": number, "avgExpense": number, "lastMonthSavingsPct": number (0-100) },
  "alerts": [ { "title": string, "description": string } ] (2-4 items),
  "suggestions": [ { "title": string, "description": string, "action": string, "priority": "high" | "medium" | "low" } ] (3-5 items)
}
Do not include any text outside the JSON or code fences. Use concrete figures grounded in the data. Do not invent data.`;

    const userContent =
      (lang === "es" ? "Datos del usuario (JSON):\n" : "User data (JSON):\n") +
      JSON.stringify(
        {
          monthly,
          snapshots: snaps ?? [],
          totalTransactions: txs?.length ?? 0,
        },
        null,
        2,
      );

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-3.6-flash",
        messages: [
          { role: "system", content: system },
          { role: "user", content: userContent },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      if (res.status === 429) throw new Error("rate_limited");
      if (res.status === 402) throw new Error("credits_exhausted");
      throw new Error(`AI Gateway error [${res.status}]: ${body}`);
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content ?? "";
    let analysis: AiAnalysis | null = null;
    try {
      const cleaned = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
      const parsed = JSON.parse(cleaned) as AiAnalysis;
      analysis = {
        summary: String(parsed.summary ?? ""),
        stats: {
          avgIncome: Number(parsed.stats?.avgIncome ?? 0),
          avgExpense: Number(parsed.stats?.avgExpense ?? 0),
          lastMonthSavingsPct: Number(parsed.stats?.lastMonthSavingsPct ?? 0),
        },
        alerts: Array.isArray(parsed.alerts)
          ? parsed.alerts.slice(0, 6).map((a) => ({
              title: String(a.title ?? ""),
              description: String(a.description ?? ""),
            }))
          : [],
        suggestions: Array.isArray(parsed.suggestions)
          ? parsed.suggestions.slice(0, 8).map((s) => ({
              title: String(s.title ?? ""),
              description: String(s.description ?? ""),
              action: String(s.action ?? ""),
              priority:
                s.priority === "high" || s.priority === "medium" || s.priority === "low"
                  ? s.priority
                  : "medium",
            }))
          : [],
      };
    } catch {
      analysis = null;
    }
    return { analysis, raw: text };
  });