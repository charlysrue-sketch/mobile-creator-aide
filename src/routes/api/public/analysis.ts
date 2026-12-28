import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Analysis } from "@/lib/api-schemas/finance";
import { callerEmail } from "@/lib/mobile-finance.server";

export const Route = createFileRoute("/api/public/analysis")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "analyzeFinances",
        input: z.object({ language: z.enum(["es", "en"]) }),
        // allowed is false when the account has no access to the assistant; analysis is then null.
        output: z.object({ allowed: z.boolean(), analysis: Analysis.nullable() }),
        handler: async ({ input, supabase, userId, request }) => {
          const { getReportsAccessFor } = await import("@/lib/billing.server");
          const access = await getReportsAccessFor(await callerEmail(supabase, request));
          if (!access.allowed) return { allowed: false, analysis: null };

          const { runFinanceAnalysis } = await import("@/lib/ai-analysis.server");
          try {
            const { analysis } = await runFinanceAnalysis(supabase, userId, input.language);
            return { allowed: true, analysis };
          } catch (error) {
            const message = error instanceof Error ? error.message : "";
            if (message === "rate_limited") throw apiError(429, "Too many requests");
            if (message === "credits_exhausted") throw apiError(402, "Assistant unavailable");
            throw error;
          }
        },
      }),
    ),
  },
});
