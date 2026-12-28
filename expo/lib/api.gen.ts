// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddTransactionInput {
  categoryId: string;
  type: "income" | "expense";
  amount: number;
  description?: string | null;
  date: string;
}
export interface AddTransactionOutput {
  id: string;
  categoryId: string;
  type: "income" | "expense" | "__unknown__";
  amount: number;
  description: string | null;
  date: string;
}
export function addTransaction(input: AddTransactionInput): Promise<AddTransactionOutput> {
  return api.post<AddTransactionOutput>(`/api/public/transactions`, input).then((data) => _knownEnums(data, {"props":{"type":{"enum":["income","expense"]}}}) as AddTransactionOutput);
}

export interface AnalyzeFinancesInput {
  language: "es" | "en";
}
export interface AnalyzeFinancesOutput {
  allowed: boolean;
  analysis: {
    summary: string;
    stats: {
      avgIncome: number;
      avgExpense: number;
      lastMonthSavingsPct: number;
    };
    alerts: {
      title: string;
      description: string;
    }[];
    suggestions: {
      title: string;
      description: string;
      action: string;
      priority: "high" | "medium" | "low" | "__unknown__";
    }[];
  } | null;
}
export function analyzeFinances(input: AnalyzeFinancesInput): Promise<AnalyzeFinancesOutput> {
  return api.post<AnalyzeFinancesOutput>(`/api/public/analysis`, input).then((data) => _knownEnums(data, {"props":{"analysis":{"anyOf":{"object":{"props":{"suggestions":{"items":{"props":{"priority":{"enum":["high","medium","low"]}}}}}}}}}}) as AnalyzeFinancesOutput);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface DeleteTransactionInput {
  id: string;
}
export interface DeleteTransactionOutput {
  ok: boolean;
}
export function deleteTransaction(input: DeleteTransactionInput): Promise<DeleteTransactionOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteTransactionOutput>(`/api/public/transactions/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetLegalLinksOutput {
  privacyUrl: string;
  termsUrl: string;
}
export function getLegalLinks(): Promise<GetLegalLinksOutput> {
  return api.get<GetLegalLinksOutput>(`/api/public/legal`);
}

export interface GetProfileOutput {
  fullName: string | null;
  email: string | null;
}
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/profile`);
}

export interface ListBudgetsInput {
  yearMonth: string;
}
export interface ListBudgetsOutput {
  budgets: {
    categoryId: string;
    amount: number;
  }[];
}
export function listBudgets(input: ListBudgetsInput): Promise<ListBudgetsOutput> {
  return api.get<ListBudgetsOutput>(`/api/public/budgets` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListCategoriesOutput {
  categories: {
    id: string;
    name: string;
    type: "income" | "expense" | "__unknown__";
    groupKey: string | null;
    sortOrder: number;
  }[];
}
export function listCategories(): Promise<ListCategoriesOutput> {
  return api.get<ListCategoriesOutput>(`/api/public/categories`).then((data) => _knownEnums(data, {"props":{"categories":{"items":{"props":{"type":{"enum":["income","expense"]}}}}}}) as ListCategoriesOutput);
}

export interface ListTransactionsInput {
  yearMonth: string;
}
export interface ListTransactionsOutput {
  transactions: {
    id: string;
    categoryId: string;
    type: "income" | "expense" | "__unknown__";
    amount: number;
    description: string | null;
    date: string;
  }[];
}
export function listTransactions(input: ListTransactionsInput): Promise<ListTransactionsOutput> {
  return api.get<ListTransactionsOutput>(`/api/public/transactions` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"transactions":{"items":{"props":{"type":{"enum":["income","expense"]}}}}}}) as ListTransactionsOutput);
}

export interface SetBudgetInput {
  categoryId: string;
  yearMonth: string;
  amount: number;
}
export interface SetBudgetOutput {
  categoryId: string;
  amount: number;
}
export function setBudget(input: SetBudgetInput): Promise<SetBudgetOutput> {
  return api.put<SetBudgetOutput>(`/api/public/budgets`, input);
}

export interface UpdateProfileInput {
  fullName: string;
}
export interface UpdateProfileOutput {
  fullName: string | null;
  email: string | null;
}
export function updateProfile(input: UpdateProfileInput): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/profile`, input);
}

export interface UpdateTransactionInput {
  id: string;
  amount?: number;
  description?: string | null;
  date?: string;
}
export interface UpdateTransactionOutput {
  id: string;
  categoryId: string;
  type: "income" | "expense" | "__unknown__";
  amount: number;
  description: string | null;
  date: string;
}
export function updateTransaction(input: UpdateTransactionInput): Promise<UpdateTransactionOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateTransactionOutput>(`/api/public/transactions/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"type":{"enum":["income","expense"]}}}) as UpdateTransactionOutput);
}
