import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { DateOnly, Transaction } from "@/lib/api-schemas/finance";
import { editTransaction, removeTransaction } from "@/lib/mobile-finance.server";

const isUuid = (value: string) => z.uuid().safeParse(value).success;

export const Route = createFileRoute("/api/public/transactions/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateTransaction",
        input: z.object({
          id: z.string(),
          amount: z.number().positive().max(1_000_000_000).optional(),
          description: z.string().max(200).nullable().optional(),
          date: DateOnly.optional(),
        }),
        output: Transaction,
        handler: async ({ input, supabase, userId }) => {
          const { id, ...patch } = input;
          if (!isUuid(id)) throw apiError(404, "Entry not found");
          return editTransaction(supabase, userId, id, withoutUndefined(patch));
        },
      }),
      apiDelete({
        name: "deleteTransaction",
        input: z.object({ id: z.string() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (!isUuid(input.id)) throw apiError(404, "Entry not found");
          await removeTransaction(supabase, userId, input.id);
          return { ok: true };
        },
      }),
    ),
  },
});
