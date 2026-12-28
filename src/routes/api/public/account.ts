import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";
import { callerEmail } from "@/lib/mobile-finance.server";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      // Deletes the caller's own account and data, and ends any subscription billed to it.
      apiDelete({
        name: "deleteAccount",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ supabase, userId, request }) => {
          const email = await callerEmail(supabase, request);
          const { deleteUserAccount } = await import("@/lib/billing.server");
          await deleteUserAccount(userId, email, true);
          return { ok: true };
        },
      }),
    ),
  },
});
