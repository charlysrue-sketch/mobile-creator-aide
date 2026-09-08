import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const transactionSchema = z.object({
  category_id: z.string().uuid(),
  type: z.enum(["income", "expense"]),
  amount: z.number().positive(),
  description: z.string().max(200).optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const yearMonthSchema = z.string().regex(/^\d{4}-\d{2}$/);

const snapshotSchema = z.object({
  year_month: yearMonthSchema,
  pay_frequency: z.enum(["monthly", "biweekly", "weekly"]),
  income: z.number().nonnegative(),
  savings: z.number().nonnegative(),
  investments: z.number().nonnegative(),
  debts: z.number().nonnegative(),
});

export const getCategories = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("categories")
      .select("*")
      .order("name");
    if (error) throw error;
    return data ?? [];
  });

export const getTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { yearMonth?: string }) =>
    z.object({ yearMonth: yearMonthSchema.optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    let query = context.supabase
      .from("transactions")
      .select("*")
      .eq("user_id", context.userId)
      .order("date", { ascending: false });

    if (data.yearMonth) {
      query = query.gte("date", `${data.yearMonth}-01`).lt("date", nextMonth(data.yearMonth));
    }

    const { data: rows, error } = await query;
    if (error) throw error;
    return rows ?? [];
  });

export const createTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => transactionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("transactions").insert({
      user_id: context.userId,
      category_id: data.category_id,
      type: data.type,
      amount: data.amount,
      description: data.description,
      date: data.date,
    });
    if (error) throw error;
    return { ok: true };
  });

export const upsertDailyTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => transactionSchema.parse(input))
  .handler(async ({ data, context }) => {
    // One entry per category per month: reuse the existing row for that month.
    const monthStart = `${data.date.slice(0, 7)}-01`;
    const [my, mm] = data.date.slice(0, 7).split("-").map(Number);
    const monthEnd = new Date(Date.UTC(my, mm, 0)).toISOString().slice(0, 10);
    const { data: existing, error: selErr } = await context.supabase
      .from("transactions")
      .select("id")
      .eq("user_id", context.userId)
      .eq("category_id", data.category_id)
      .eq("type", data.type)
      .gte("date", monthStart)
      .lte("date", monthEnd)
      .order("date", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (selErr) throw selErr;
    if (existing) {
      const { error } = await context.supabase
        .from("transactions")
        .update({
          amount: data.amount,
          description: data.description,
          date: data.date,
        })
        .eq("id", existing.id)
        .eq("user_id", context.userId);
      if (error) throw error;

    } else {
      const { error } = await context.supabase.from("transactions").insert({
        user_id: context.userId,
        category_id: data.category_id,
        type: data.type,
        amount: data.amount,
        description: data.description,
        date: data.date,
      });
      if (error) throw error;
    }
    return { ok: true };
  });

export const deleteTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: string) => z.string().uuid().parse(input))
  .handler(async ({ data: id, context }) => {
    const { error } = await context.supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });

export const updateTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        amount: z.number().positive().optional(),
        description: z.string().max(200).nullable().optional(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { id, ...patch } = data;
    const { error } = await context.supabase
      .from("transactions")
      .update(patch)
      .eq("id", id)
      .eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });

export const getBudgets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { yearMonth?: string }) =>
    z.object({ yearMonth: yearMonthSchema.optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const yearMonth = data.yearMonth ?? currentYearMonth();
    const { data: rows, error } = await context.supabase
      .from("monthly_budgets")
      .select("*")
      .eq("user_id", context.userId)
      .eq("year_month", yearMonth);
    if (error) throw error;
    return rows ?? [];
  });

export const upsertBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        category_id: z.string().uuid(),
        year_month: yearMonthSchema,
        amount: z.number().nonnegative(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("monthly_budgets").upsert(
      {
        user_id: context.userId,
        category_id: data.category_id,
        year_month: data.year_month,
        amount: data.amount,
      },
      { onConflict: "user_id, category_id, year_month" },
    );
    if (error) throw error;
    return { ok: true };
  });

function currentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function nextMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1);
  date.setMonth(date.getMonth() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export const getSnapshot = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { yearMonth: string }) =>
    z.object({ yearMonth: yearMonthSchema }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("monthly_snapshots")
      .select("*")
      .eq("user_id", context.userId)
      .eq("year_month", data.yearMonth)
      .maybeSingle();
    if (error) throw error;
    return row;
  });

export const upsertSnapshot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => snapshotSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("monthly_snapshots").upsert(
      {
        user_id: context.userId,
        year_month: data.year_month,
        pay_frequency: data.pay_frequency,
        income: data.income,
        savings: data.savings,
        investments: data.investments,
        debts: data.debts,
      },
      { onConflict: "user_id, year_month" },
    );
    if (error) throw error;
    return { ok: true };
  });

const draftSchema = z.object({
  income_amount: z.number().nonnegative(),
  frequency: z.enum(["weekly", "biweekly", "monthly"]),
  expenses: z.record(z.string(), z.array(z.string())),
  saved_income_amount: z.number().nonnegative().optional(),
  saved_expenses: z.record(z.string(), z.string()).optional(),
  year_month: yearMonthSchema.optional(),
});

export const getDraft = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { yearMonth: string }) =>
    z.object({ yearMonth: yearMonthSchema }).parse(input),
  )
  .handler(async ({ data: input, context }) => {
    const { data, error } = await context.supabase
      .from("transaction_drafts")
      .select("*")
      .eq("user_id", context.userId)
      .eq("year_month", input.yearMonth)
      .maybeSingle();
    if (error) throw error;
    return data;
  });

export const saveDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => draftSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("transaction_drafts").upsert(
      {
        user_id: context.userId,
        income_amount: data.income_amount,
        frequency: data.frequency,
        expenses: data.expenses,
        year_month: data.year_month ?? currentYearMonth(),
        ...(data.saved_income_amount !== undefined
          ? { saved_income_amount: data.saved_income_amount }
          : {}),
        ...(data.saved_expenses !== undefined ? { saved_expenses: data.saved_expenses } : {}),
      },
      { onConflict: "user_id,year_month" },
    );
    if (error) throw error;
    return { ok: true };
  });
