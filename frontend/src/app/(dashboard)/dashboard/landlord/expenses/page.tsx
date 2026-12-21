"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  Building2,
  CalendarDays,
  FileText,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Tags,
  Upload,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import {
  createExpense,
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  getExpenseReceiptUrl,
  listManagedExpenses,
  updateExpense,
  uploadExpenseReceipt,
  type Expense,
  type ExpenseCategory,
  type ExpensePaymentMethod,
} from "@/lib/expenses";
import { listMyProperties, type MyProperty } from "@/lib/properties";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  REPAIRS_MAINTENANCE: "Repairs & maintenance",
  CLEANING: "Cleaning",
  SECURITY: "Security",
  UTILITIES: "Utilities",
  PROPERTY_MANAGEMENT: "Property management",
  INSURANCE: "Insurance",
  TAXES_LEVIES: "Taxes & levies",
  RENOVATION: "Renovation",
  OTHER: "Other",
};

const METHOD_LABELS: Record<ExpensePaymentMethod, string> = {
  CASH: "Cash",
  BANK_TRANSFER: "Bank transfer",
  CARD: "Card",
  MOBILE_MONEY: "Mobile money",
  OTHER: "Other",
};

function formatNaira(value: number) {
  return `₦${value.toLocaleString()}`;
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toDateInput(value?: string) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

interface ExpenseFormState {
  propertyId: string;
  category: ExpenseCategory | "";
  description: string;
  amount: string;
  expenseDate: string;
  paymentMethod: ExpensePaymentMethod | "";
}

const EMPTY_FORM: ExpenseFormState = {
  propertyId: "",
  category: "",
  description: "",
  amount: "",
  expenseDate: "",
  paymentMethod: "",
};

export default function LandlordExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [propertyFilter, setPropertyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "VOID" | "ALL">(
    "ACTIVE"
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [form, setForm] = useState<ExpenseFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Expense | null>(null);
  const [voidTarget, setVoidTarget] = useState<Expense | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [receiptUploading, setReceiptUploading] = useState(false);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, props] = await Promise.all([
        listManagedExpenses({
          status: statusFilter === "ALL" ? undefined : statusFilter,
          propertyId: propertyFilter === "ALL" ? undefined : propertyFilter,
          category: categoryFilter === "ALL" ? undefined : categoryFilter,
          from: fromDate || undefined,
          to: toDate || undefined,
        }),
        listMyProperties(),
      ]);
      setExpenses(data);
      setProperties(props);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load expenses."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, propertyFilter, categoryFilter, fromDate, toDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return expenses;
    return expenses.filter((expense) =>
      [
        expense.reference,
        expense.description,
        expense.property?.title ?? "",
        CATEGORY_LABELS[expense.category] ?? "",
        expense.recordedBy?.fullName ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [expenses, search]);

  const stats = useMemo(() => {
    const active = expenses.filter((e) => e.status === "ACTIVE");
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonth = active.filter(
      (e) => new Date(e.expenseDate) >= monthStart
    );
    const byCategory = new Map<string, number>();
    const byProperty = new Map<string, { title: string; total: number }>();
    for (const expense of active) {
      byCategory.set(
        expense.category,
        (byCategory.get(expense.category) ?? 0) + expense.amount
      );
      const key = expense.property?.id ?? "unknown";
      const entry = byProperty.get(key) ?? {
        title: expense.property?.title ?? "Unknown property",
        total: 0,
      };
      entry.total += expense.amount;
      byProperty.set(key, entry);
    }
    return {
      total: active.reduce((sum, e) => sum + e.amount, 0),
      monthTotal: thisMonth.reduce((sum, e) => sum + e.amount, 0),
      monthCount: thisMonth.length,
      count: active.length,
      byCategory: Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]),
      byProperty: Array.from(byProperty.values()).sort(
        (a, b) => b.total - a.total
      ),
    };
  }, [expenses]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, expenseDate: toDateInput(new Date().toISOString()) });
    setShowForm(true);
    setNotice(null);
  }

  function openEdit(expense: Expense) {
    setEditing(expense);
    setForm({
      propertyId: expense.property?.id ?? "",
      category: expense.category,
      description: expense.description,
      amount: String(expense.amount),
      expenseDate: toDateInput(expense.expenseDate),
      paymentMethod: expense.paymentMethod,
    });
    setShowForm(true);
    setNotice(null);
  }

  const formValid =
    form.propertyId &&
    form.category &&
    form.description.trim().length >= 3 &&
    Number(form.amount) > 0 &&
    form.expenseDate &&
    form.paymentMethod;

  async function submitForm() {
    if (!formValid || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        category: form.category as ExpenseCategory,
        description: form.description.trim(),
        amount: Number(form.amount),
        expenseDate: new Date(`${form.expenseDate}T12:00:00`).toISOString(),
        paymentMethod: form.paymentMethod as ExpensePaymentMethod,
      };
      if (editing) {
        const updated = await updateExpense(editing.id, payload);
        setExpenses((prev) =>
          prev.map((e) => (e.id === updated.id ? updated : e))
        );
        setNotice(`Expense ${updated.reference} updated.`);
      } else {
        const created = await createExpense({
          ...payload,
          propertyId: form.propertyId,
        });
        setExpenses((prev) => [created, ...prev]);
        setNotice(`Expense ${created.reference} recorded.`);
      }
      setShowForm(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : "Failed to save expense.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmVoid() {
    if (!voidTarget || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const updated = await updateExpense(voidTarget.id, {
        status: "VOID",
        voidReason: voidReason.trim() || undefined,
      });
      setExpenses((prev) => prev.filter((e) => e.id !== updated.id));
      setNotice(`Expense ${updated.reference} voided.`);
      setSelected(null);
      setVoidTarget(null);
      setVoidReason("");
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : "Failed to void expense.");
    } finally {
      setSaving(false);
    }
  }

  async function restoreExpense(expense: Expense) {
    setSaving(true);
    setNotice(null);
    try {
      const updated = await updateExpense(expense.id, { status: "ACTIVE" });
      if (statusFilter === "VOID") {
        setExpenses((prev) => prev.filter((e) => e.id !== updated.id));
      }
      setNotice(`Expense ${updated.reference} restored.`);
      setSelected(null);
    } catch (err) {
      setNotice(
        err instanceof ApiError ? err.message : "Failed to restore expense."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleReceiptFile(file: File | null) {
    if (!file || !selected || receiptUploading) return;
    setReceiptUploading(true);
    setNotice(null);
    try {
      const result = await uploadExpenseReceipt(selected.id, file);
      setExpenses((prev) =>
        prev.map((e) =>
          e.id === selected.id
            ? { ...e, hasReceipt: result.hasReceipt, receiptFilename: result.receiptFilename }
            : e
        )
      );
      setSelected((prev) =>
        prev
          ? { ...prev, hasReceipt: result.hasReceipt, receiptFilename: result.receiptFilename }
          : prev
      );
      setNotice("Receipt uploaded.");
    } catch (err) {
      setNotice(
        err instanceof ApiError ? err.message : "Failed to upload receipt."
      );
    } finally {
      setReceiptUploading(false);
      if (receiptInputRef.current) receiptInputRef.current.value = "";
    }
  }

  async function viewReceipt(expense: Expense) {
    setNotice(null);
    try {
      const url = await getExpenseReceiptUrl(expense.id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setNotice(
        err instanceof ApiError ? err.message : "Failed to open receipt."
      );
    }
  }

  return (
    <DashboardShell
      title="Expenses"
      description="Track property expenses, upload receipts and monitor spending across your portfolio."
      role="LANDLORD"
    >
      <div className="space-y-6">
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <Receipt size={16} />
            {notice}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Total expenses", value: formatNaira(stats.total) },
            {
              label: "This month",
              value: `${formatNaira(stats.monthTotal)} · ${stats.monthCount} record${stats.monthCount === 1 ? "" : "s"}`,
            },
            { label: "Active records", value: stats.count },
            {
              label: "Top category",
              value: stats.byCategory[0]
                ? `${CATEGORY_LABELS[stats.byCategory[0][0] as ExpenseCategory] ?? stats.byCategory[0][0]} · ${formatNaira(stats.byCategory[0][1])}`
                : "—",
            },
          ].map((card) => (
            <div key={card.label} className={`${cardClass} p-4`}>
              <p className="text-xs text-zinc-500">{card.label}</p>
              <p className="mt-1 text-lg font-bold text-white">{card.value}</p>
            </div>
          ))}
        </div>

        {(stats.byCategory.length > 0 || stats.byProperty.length > 0) && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className={`${cardClass} p-5`}>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Tags size={15} className="text-blue-400" />
                By category
              </h2>
              <div className="mt-3 space-y-2">
                {stats.byCategory.slice(0, 6).map(([category, total]) => (
                  <div key={category} className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">
                      {CATEGORY_LABELS[category as ExpenseCategory] ?? category}
                    </span>
                    <span className="font-medium text-zinc-200">
                      {formatNaira(total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className={`${cardClass} p-5`}>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Building2 size={15} className="text-blue-400" />
                By property
              </h2>
              <div className="mt-3 space-y-2">
                {stats.byProperty.slice(0, 6).map((entry) => (
                  <div
                    key={entry.title}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="truncate text-zinc-400">{entry.title}</span>
                    <span className="shrink-0 font-medium text-zinc-200">
                      {formatNaira(entry.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reference, description or property…"
              className={`${inputClass} pl-9`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="rounded-lg border border-zinc-700/50 bg-black/50 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              aria-label="Filter by category"
            >
              <option value="ALL">All categories</option>
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
            <select
              value={propertyFilter}
              onChange={(event) => setPropertyFilter(event.target.value)}
              className="rounded-lg border border-zinc-700/50 bg-black/50 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              aria-label="Filter by property"
            >
              <option value="ALL">All properties</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as typeof statusFilter)
              }
              className="rounded-lg border border-zinc-700/50 bg-black/50 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              aria-label="Filter by status"
            >
              <option value="ACTIVE">Active</option>
              <option value="VOID">Voided</option>
              <option value="ALL">All statuses</option>
            </select>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="rounded-lg border border-zinc-700/50 bg-black/50 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              aria-label="From date"
            />
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="rounded-lg border border-zinc-700/50 bg-black/50 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              aria-label="To date"
            />
            <button
              onClick={() => void load()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-xs text-zinc-300 transition hover:border-white/20 hover:text-white"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-500"
            >
              <Plus size={14} />
              Add expense
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className={`${cardClass} h-20 animate-pulse`} />
            ))}
          </div>
        ) : error ? (
          <div className={`${cardClass} flex flex-col items-center gap-3 p-10 text-center`}>
            <AlertTriangle className="text-red-400" size={28} />
            <p className="text-sm text-zinc-400">{error}</p>
            <button
              onClick={() => void load()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className={`${cardClass} flex flex-col items-center gap-3 p-12 text-center`}>
            <Receipt className="text-zinc-600" size={32} />
            <p className="text-sm text-zinc-400">
              {expenses.length === 0
                ? "No expenses recorded yet. Add your first property expense to start tracking spending."
                : "No expenses match your filters."}
            </p>
            {expenses.length === 0 && (
              <button
                onClick={openCreate}
                className="mt-1 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
              >
                <Plus size={15} />
                Add expense
              </button>
            )}
          </div>
        ) : (
          <div className={`${cardClass} divide-y divide-white/[0.06]`}>
            {filtered.map((expense) => (
              <button
                key={expense.id}
                onClick={() => setSelected(expense)}
                className="flex w-full flex-col gap-2 px-5 py-4 text-left transition hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-xs text-zinc-500">
                      {expense.reference}
                    </p>
                    <StatusPill status={expense.status} />
                    {expense.hasReceipt && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-500">
                        <FileText size={10} /> Receipt
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-white">
                    {expense.description}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-zinc-500">
                    {CATEGORY_LABELS[expense.category] ?? expense.category} ·{" "}
                    {expense.property?.title ?? "Property"} ·{" "}
                    {formatDate(expense.expenseDate)} ·{" "}
                    {METHOD_LABELS[expense.paymentMethod] ??
                      expense.paymentMethod}
                  </p>
                </div>
                <p className="shrink-0 text-base font-bold text-white">
                  {formatNaira(expense.amount)}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setShowForm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? "Edit expense" : "Add expense"}
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <Banknote size={18} className="text-blue-400" />
                {editing ? `Edit ${editing.reference}` : "Add expense"}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto px-6 py-5">
              {!editing && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Property <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={form.propertyId}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, propertyId: event.target.value }))
                    }
                    className={inputClass}
                  >
                    <option value="">Select a property…</option>
                    {properties.map((property) => (
                      <option key={property.id} value={property.id}>
                        {property.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Category <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        category: event.target.value as ExpenseCategory,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Select…</option>
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {CATEGORY_LABELS[category]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Payment method <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={form.paymentMethod}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        paymentMethod: event.target
                          .value as ExpensePaymentMethod,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Select…</option>
                    {EXPENSE_PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {METHOD_LABELS[method]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  rows={2}
                  maxLength={1000}
                  placeholder="e.g. Replaced faulty bathroom taps in Unit 2"
                  className={`${inputClass} resize-none`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Amount (₦) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, amount: event.target.value }))
                    }
                    placeholder="0.00"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Expense date <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.expenseDate}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        expenseDate: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => void submitForm()}
                disabled={!formValid || saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {saving ? "Saving…" : editing ? "Save changes" : "Record expense"}
              </button>
            </div>
          </div>
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Expense details"
            className={`${cardClass} flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="font-mono text-sm font-bold text-white">
                  {selected.reference}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {selected.property?.title ?? "Property"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold text-white">
                  {formatNaira(selected.amount)}
                </p>
                <StatusPill status={selected.status} />
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-zinc-500">Category</dt>
                  <dd className="text-zinc-200">
                    {CATEGORY_LABELS[selected.category]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Expense date</dt>
                  <dd className="text-zinc-200">
                    {formatDate(selected.expenseDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Payment method</dt>
                  <dd className="text-zinc-200">
                    {METHOD_LABELS[selected.paymentMethod]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Recorded by</dt>
                  <dd className="text-zinc-200">
                    {selected.recordedBy?.fullName ?? "—"}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-xs text-zinc-500">Description</p>
                <p className="mt-1 rounded-lg border border-white/[0.07] bg-black/40 px-3 py-2 text-sm text-zinc-300">
                  {selected.description}
                </p>
              </div>

              {selected.status === "VOID" && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  Voided{selected.voidReason ? ` — ${selected.voidReason}` : ""}
                  {selected.voidedAt
                    ? ` on ${formatDate(selected.voidedAt)}`
                    : ""}
                  . This record is excluded from totals.
                </p>
              )}

              <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-black/40 px-3 py-2.5">
                <div>
                  <p className="text-xs font-medium text-zinc-400">Receipt</p>
                  <p className="text-[11px] text-zinc-600">
                    {selected.hasReceipt
                      ? selected.receiptFilename ?? "Attached"
                      : "No receipt attached"}
                  </p>
                </div>
                <div className="flex gap-2">
                  {selected.hasReceipt && (
                    <button
                      onClick={() => void viewReceipt(selected)}
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
                    >
                      View
                    </button>
                  )}
                  {selected.status === "ACTIVE" && (
                    <>
                      <input
                        ref={receiptInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        className="hidden"
                        onChange={(event) =>
                          void handleReceiptFile(event.target.files?.[0] ?? null)
                        }
                      />
                      <button
                        onClick={() => receiptInputRef.current?.click()}
                        disabled={receiptUploading}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:text-white disabled:opacity-50"
                      >
                        <Upload size={12} />
                        {receiptUploading
                          ? "Uploading…"
                          : selected.hasReceipt
                            ? "Replace"
                            : "Upload"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              {selected.status === "ACTIVE" ? (
                <>
                  <button
                    onClick={() => {
                      openEdit(selected);
                      setSelected(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:text-white"
                  >
                    <Pencil size={14} />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setVoidTarget(selected);
                      setVoidReason("");
                    }}
                    className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/20"
                  >
                    Void expense
                  </button>
                </>
              ) : (
                <button
                  onClick={() => void restoreExpense(selected)}
                  disabled={saving}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {saving ? "Restoring…" : "Restore expense"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {voidTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setVoidTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Void expense"
            className={`${cardClass} w-full max-w-md overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="text-lg font-bold text-white">Void expense</h2>
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 px-6 py-5">
              <p className="text-sm text-zinc-400">
                Voiding <span className="font-mono text-white">{voidTarget.reference}</span> ({formatNaira(voidTarget.amount)})
                removes it from totals but keeps the record for audit
                purposes. This cannot be undone automatically — the expense
                can be restored later.
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Reason (optional)
                </label>
                <textarea
                  value={voidReason}
                  onChange={(event) => setVoidReason(event.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="e.g. Recorded against the wrong property"
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <button
                onClick={() => setVoidTarget(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => void confirmVoid()}
                disabled={saving}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
              >
                {saving ? "Voiding…" : "Void expense"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
