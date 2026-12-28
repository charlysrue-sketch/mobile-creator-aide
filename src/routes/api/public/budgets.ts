import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPut } from "@/lib/api-route";
import { Budget, YearMonth } from "@/lib/api-schemas/finance";

export const Route = createFileRoute("/api/public/budgets")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBudgets",
        input: z.object({ yearMonth: YearMonth }),
        output: z.object({ budgets: z.array(Budget) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("monthly_budgets")
            .select("category_id, amount")
            .eq("user_id", userId)
            .eq("year_month", input.yearMonth);
          if (error) throw error;
          return {
            budgets: (data ?? []).map((row) => ({
              categoryId: row.category_id,
              amount: Number(row.amount),
            })),
          };
        },
      }),
      apiPut({
        name: "setBudget",
        input: z.object({
          categoryId: z.uuid(),
          yearMonth: YearMonth,
          amount: z.number().nonnegative().max(1_000_000_000),
        }),
        output: Budget,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("monthly_budgets")
            .upsert(
              {
                user_id: userId,
                category_id: input.categoryId,
                year_month: input.yearMonth,
                amount: input.amount,
              },
              { onConflict: "user_id, category_id, year_month" },
            )
            .select("category_id, amount")
            .single();
          if (error) throw error;
          return { categoryId: data.category_id, amount: Number(data.amount) };
        },
      }),
    ),
  },
});
