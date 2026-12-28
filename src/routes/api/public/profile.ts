import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { Profile } from "@/lib/api-schemas/finance";
import { callerEmail } from "@/lib/mobile-finance.server";

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: Profile,
        handler: async ({ supabase, userId, request }) => {
          const { data, error } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          return {
            fullName: data?.full_name ?? null,
            email: data?.email ?? (await callerEmail(supabase, request)),
          };
        },
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({ fullName: z.string().trim().min(1).max(100) }),
        output: Profile,
        handler: async ({ input, supabase, userId, request }) => {
          const email = await callerEmail(supabase, request);
          const { data, error } = await supabase
            .from("profiles")
            .upsert({ id: userId, full_name: input.fullName, email })
            .select("full_name, email")
            .single();
          if (error) throw error;
          return { fullName: data.full_name, email: data.email };
        },
      }),
    ),
  },
});
