// Schemas of the phone app's operations. Installed builds depend on them: change them additively.
import { z } from "zod/v4";

export const YearMonth = z.string().regex(/^\d{4}-\d{2}$/);
export const DateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const TransactionType = z.enum(["income", "expense"]);

export const Category = z.object({
  id: z.uuid(),
  name: z.string(),
  type: TransactionType,
  groupKey: z.string().nullable(),
  sortOrder: z.number(),
});

export const Transaction = z.object({
  id: z.uuid(),
  categoryId: z.uuid(),
  type: TransactionType,
  amount: z.number(),
  description: z.string().nullable(),
  date: DateOnly,
});

export const Budget = z.object({ categoryId: z.uuid(), amount: z.number() });

export const Profile = z.object({ fullName: z.string().nullable(), email: z.string().nullable() });

export const Analysis = z.object({
  summary: z.string(),
  stats: z.object({
    avgIncome: z.number(),
    avgExpense: z.number(),
    lastMonthSavingsPct: z.number(),
  }),
  alerts: z.array(z.object({ title: z.string(), description: z.string() })),
  suggestions: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      action: z.string(),
      priority: z.enum(["high", "medium", "low"]),
    }),
  ),
});
