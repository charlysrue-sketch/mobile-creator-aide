// Saving rules for the phone app's transactions. They mirror the web form: one amount per
// category per month, updated in place, and the web's saved form values kept in step.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { apiError } from "./api-route";

type Db = SupabaseClient<Database>;
type TxRow = Pick<
  Database["public"]["Tables"]["transactions"]["Row"],
  "id" | "category_id" | "type" | "amount" | "description" | "date"
>;

const TX_COLUMNS = "id, category_id, type, amount, description, date";

export function toTransaction(row: TxRow) {
  return {
    id: row.id,
    categoryId: row.category_id,
    type: row.type === "income" ? ("income" as const) : ("expense" as const),
    amount: Number(row.amount),
    description: row.description,
    date: row.date,
  };
}

export function monthRange(yearMonth: string): { start: string; end: string } {
  const [year = 0, month = 1] = yearMonth.split("-").map(Number);
  const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  return { start: `${yearMonth}-01`, end };
}

function stringRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {};
}

// The web's add-transaction form remembers what it last saved for the month. Keep that in step
// with a change made on the phone, so the next save on the web does not overwrite it.
async function syncWebForm(
  supabase: Db,
  userId: string,
  row: TxRow,
  total: number | null,
): Promise<void> {
  try {
    const yearMonth = row.date.slice(0, 7);
    const { data: category } = await supabase
      .from("categories")
      .select("id, name, type")
      .eq("id", row.category_id)
      .maybeSingle();
    if (!category) return;
    const { data: draft } = await supabase
      .from("transaction_drafts")
      .select("frequency, income_amount, expenses, saved_income_amount, saved_expenses")
      .eq("user_id", userId)
      .eq("year_month", yearMonth)
      .maybeSingle();

    const expenses = stringRecord(draft?.expenses);
    const savedExpenses = stringRecord(draft?.saved_expenses);
    let incomeAmount = Number(draft?.income_amount ?? 0);
    let savedIncome = Number(draft?.saved_income_amount ?? 0);

    if (row.type === "income") {
      // The web form has one income field, saved under the first income category by name.
      const { data: first } = await supabase
        .from("categories")
        .select("id")
        .eq("type", "income")
        .order("name")
        .limit(1)
        .maybeSingle();
      if (first?.id !== category.id) return;
      incomeAmount = total ?? 0;
      savedIncome = total ?? 0;
    } else if (total === null) {
      delete expenses[category.name];
      delete savedExpenses[category.name];
    } else {
      expenses[category.name] = [String(total)];
      savedExpenses[category.name] = String(total);
    }

    const { error } = await supabase.from("transaction_drafts").upsert(
      {
        user_id: userId,
        year_month: yearMonth,
        ...(draft?.frequency ? { frequency: draft.frequency } : {}),
        income_amount: incomeAmount,
        saved_income_amount: savedIncome,
        expenses: expenses as Database["public"]["Tables"]["transaction_drafts"]["Insert"]["expenses"],
        saved_expenses:
          savedExpenses as Database["public"]["Tables"]["transaction_drafts"]["Insert"]["saved_expenses"],
      },
      { onConflict: "user_id,year_month" },
    );
    if (error) console.error("[mobile] could not sync the web form", error.message);
  } catch (error) {
    console.error("[mobile] could not sync the web form", error);
  }
}

export async function listMonthTransactions(supabase: Db, userId: string, yearMonth: string) {
  const { start, end } = monthRange(yearMonth);
  const { data, error } = await supabase
    .from("transactions")
    .select(TX_COLUMNS)
    .eq("user_id", userId)
    .gte("date", start)
    .lte("date", end)
    .order("date", { ascending: false })
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(toTransaction);
}

// Adds an amount: a category that already has an entry this month grows by it, as the web's
// "+" row does; otherwise a new entry is created.
export async function addTransaction(
  supabase: Db,
  userId: string,
  input: {
    categoryId: string;
    type: "income" | "expense";
    amount: number;
    description?: string | null | undefined;
    date: string;
  },
) {
  const { data: category, error: catErr } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", input.categoryId)
    .maybeSingle();
  if (catErr) throw catErr;
  if (!category || category.type !== input.type) throw apiError(400, "Choose a category for this entry");

  const { start, end } = monthRange(input.date.slice(0, 7));
  const { data: existing, error: selErr } = await supabase
    .from("transactions")
    .select(TX_COLUMNS)
    .eq("user_id", userId)
    .eq("category_id", input.categoryId)
    .eq("type", input.type)
    .gte("date", start)
    .lte("date", end)
    .order("date", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (selErr) throw selErr;

  const description = input.description?.trim() || null;
  let saved: TxRow;
  if (existing) {
    const amount = Math.round((Number(existing.amount) + input.amount) * 100) / 100;
    const { data, error } = await supabase
      .from("transactions")
      .update({
        amount,
        date: input.date,
        ...(description ? { description } : {}),
      })
      .eq("id", existing.id)
      .eq("user_id", userId)
      .select(TX_COLUMNS)
      .single();
    if (error) throw error;
    saved = data;
  } else {
    const { data, error } = await supabase
      .from("transactions")
      .insert({
        user_id: userId,
        category_id: input.categoryId,
        type: input.type,
        amount: input.amount,
        description,
        date: input.date,
      })
      .select(TX_COLUMNS)
      .single();
    if (error) throw error;
    saved = data;
  }
  await syncWebForm(supabase, userId, saved, Number(saved.amount));
  return toTransaction(saved);
}

export async function editTransaction(
  supabase: Db,
  userId: string,
  id: string,
  patch: { amount?: number; description?: string | null; date?: string },
) {
  const { data, error } = await supabase
    .from("transactions")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select(TX_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(404, "Entry not found");
  await syncWebForm(supabase, userId, data, Number(data.amount));
  return toTransaction(data);
}

export async function removeTransaction(supabase: Db, userId: string, id: string) {
  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select(TX_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(404, "Entry not found");
  await syncWebForm(supabase, userId, data, null);
}

// The signed-in caller's email, read from the token the phone sent.
export async function callerEmail(supabase: Db, request: Request): Promise<string> {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data, error } = await supabase.auth.getUser(token);
  const email = data.user?.email;
  if (error || !email) throw apiError(401, "Sign-in required");
  return email;
}
