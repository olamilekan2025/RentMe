import { apiRequest } from "@/lib/api";

export const EXPENSE_CATEGORIES = [
  "REPAIRS_MAINTENANCE",
  "CLEANING",
  "SECURITY",
  "UTILITIES",
  "PROPERTY_MANAGEMENT",
  "INSURANCE",
  "TAXES_LEVIES",
  "RENOVATION",
  "OTHER",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_PAYMENT_METHODS = [
  "CASH",
  "BANK_TRANSFER",
  "CARD",
  "MOBILE_MONEY",
  "OTHER",
] as const;

export type ExpensePaymentMethod =
  (typeof EXPENSE_PAYMENT_METHODS)[number];

export type ExpenseStatus = "ACTIVE" | "VOID";

export interface Expense {
  id: string;
  reference: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  currency: string;
  expenseDate: string;
  paymentMethod: ExpensePaymentMethod;
  status: ExpenseStatus;
  hasReceipt?: boolean;
  receiptFilename?: string;
  voidReason?: string;
  voidedAt?: string;
  createdAt: string;
  updatedAt: string;
  property: {
    id: string;
    title: string;
    slug?: string;
    town?: string;
    address?: string;
    type?: string;
    images?: string[];
    status?: string;
  } | null;
  recordedBy?: {
    id?: string;
    _id?: string;
    fullName?: string;
    role?: string;
  } | null;
}

interface RawExpense {
  _id: string;
  reference: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  currency: string;
  expenseDate: string;
  paymentMethod: ExpensePaymentMethod;
  status: ExpenseStatus;
  hasReceipt?: boolean;
  receiptFilename?: string;
  voidReason?: string;
  voidedAt?: string;
  createdAt: string;
  updatedAt: string;
  property: {
    _id: string;
    title: string;
    slug?: string;
    town?: string;
    address?: string;
    type?: string;
    images?: string[];
    status?: string;
  } | null;
  recordedBy?: {
    _id?: string;
    fullName?: string;
    role?: string;
  } | null;
}

function normalizeExpense(raw: RawExpense): Expense {
  return {
    id: raw._id,
    reference: raw.reference,
    category: raw.category,
    description: raw.description,
    amount: raw.amount,
    currency: raw.currency,
    expenseDate: raw.expenseDate,
    paymentMethod: raw.paymentMethod,
    status: raw.status,
    hasReceipt: raw.hasReceipt,
    receiptFilename: raw.receiptFilename,
    voidReason: raw.voidReason,
    voidedAt: raw.voidedAt,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    property: raw.property
      ? {
          id: raw.property._id,
          title: raw.property.title,
          slug: raw.property.slug,
          town: raw.property.town,
          address: raw.property.address,
          type: raw.property.type,
          images: raw.property.images,
          status: raw.property.status,
        }
      : null,
    recordedBy: raw.recordedBy
      ? {
          id: raw.recordedBy._id,
          fullName: raw.recordedBy.fullName,
          role: raw.recordedBy.role,
        }
      : null,
  };
}

export interface ExpenseFilters {
  propertyId?: string;
  category?: string;
  status?: string;
  from?: string;
  to?: string;
}

export async function listManagedExpenses(
  filters?: ExpenseFilters
): Promise<Expense[]> {
  const params = new URLSearchParams();
  if (filters?.propertyId) params.set("propertyId", filters.propertyId);
  if (filters?.category) params.set("category", filters.category);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.from) params.set("from", filters.from);
  if (filters?.to) params.set("to", filters.to);
  const query = params.toString() ? `?${params.toString()}` : "";

  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { expenses: RawExpense[] };
  }>(`/expenses/managed${query}`);

  return response.data.expenses.map(normalizeExpense);
}

export async function createExpense(input: {
  propertyId: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  expenseDate: string;
  paymentMethod: ExpensePaymentMethod;
}): Promise<Expense> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { expense: RawExpense };
  }>("/expenses", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return normalizeExpense(response.data.expense);
}

export async function updateExpense(
  id: string,
  input: Partial<{
    category: ExpenseCategory;
    description: string;
    amount: number;
    expenseDate: string;
    paymentMethod: ExpensePaymentMethod;
    status: ExpenseStatus;
    voidReason?: string;
  }>
): Promise<Expense> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { expense: RawExpense };
  }>(`/expenses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return normalizeExpense(response.data.expense);
}

export async function uploadExpenseReceipt(
  expenseId: string,
  file: File
): Promise<{ hasReceipt: boolean; receiptFilename?: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: {
      expense: { id: string; hasReceipt: boolean; receiptFilename?: string };
    };
  }>(`/expenses/${expenseId}/receipt`, {
    method: "POST",
    body: formData,
  });

  return response.data.expense;
}

export async function getExpenseReceiptUrl(
  expenseId: string
): Promise<string> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { url: string };
  }>(`/expenses/${expenseId}/receipt-url`);

  return response.data.url;
}
