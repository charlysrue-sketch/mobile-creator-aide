import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/legal")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getLegalLinks",
        public: true,
        output: z.object({ privacyUrl: z.string(), termsUrl: z.string() }),
        handler: async ({ request }) => {
          const site = (process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin).replace(/\/$/, "");
          return { privacyUrl: `${site}/privacy`, termsUrl: `${site}/terms` };
        },
      }),
    ),
  },
});
