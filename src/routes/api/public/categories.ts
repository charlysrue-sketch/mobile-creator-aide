import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Category } from "@/lib/api-schemas/finance";

export const Route = createFileRoute("/api/public/categories")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCategories",
        output: z.object({ categories: z.array(Category) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("categories")
            .select("id, name, type, group_key, sort_order")
            .order("sort_order")
            .order("name");
          if (error) throw error;
          return {
            categories: (data ?? []).map((row) => ({
              id: row.id,
              name: row.name,
              type: row.type === "income" ? ("income" as const) : ("expense" as const),
              groupKey: row.group_key,
              sortOrder: row.sort_order,
            })),
          };
        },
      }),
    ),
  },
});
