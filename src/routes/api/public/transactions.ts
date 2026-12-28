import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { DateOnly, Transaction, TransactionType, YearMonth } from "@/lib/api-schemas/finance";
import { addTransaction, listMonthTransactions } from "@/lib/mobile-finance.server";

export const Route = createFileRoute("/api/public/transactions")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTransactions",
        input: z.object({ yearMonth: YearMonth }),
        output: z.object({ transactions: z.array(Transaction) }),
        handler: async ({ input, supabase, userId }) => ({
          transactions: await listMonthTransactions(supabase, userId, input.yearMonth),
        }),
      }),
      apiPost({
        name: "addTransaction",
        input: z.object({
          categoryId: z.uuid(),
          type: TransactionType,
          amount: z.number().positive().max(1_000_000_000),
          description: z.string().max(200).nullable().optional(),
          date: DateOnly,
        }),
        output: Transaction,
        handler: async ({ input, supabase, userId }) => addTransaction(supabase, userId, input),
      }),
    ),
  },
});
