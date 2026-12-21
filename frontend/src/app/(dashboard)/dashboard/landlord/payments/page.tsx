"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  UserRound,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  listManagedPayments,
  recordPayment,
  PAYMENT_PROVIDERS,
  PAYMENT_PURPOSES,
  PAYMENT_STATUSES,
  type Payment,
  type PaymentProvider,
  type PaymentPurpose,
  type PaymentStatus,
} from "@/lib/payments";
import { listManagedRentals, type Rental } from "@/lib/rentals";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | PaymentStatus;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All payments" },
  { value: "SUCCESSFUL", label: "Successful" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

const PURPOSE_LABELS: Record<PaymentPurpose, string> = {
  RENT: "Rent",
  SECURITY_DEPOSIT: "Security deposit",
  SERVICE_FEE: "Service fee",
  OTHER: "Other",
};

const PROVIDER_LABELS: Record<PaymentProvider, string> = {
  OFFLINE: "Offline payment",
  BANK_TRANSFER: "Bank transfer",
  CASH: "Cash",
  OTHER: "Other",
};

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function LandlordPaymentsPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    rentalId: "",
    amount: "",
    purpose: "RENT" as PaymentPurpose,
    status: "SUCCESSFUL" as PaymentStatus,
    provider: "OFFLINE" as PaymentProvider,
    providerReference: "",
    paidAt: "",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [paymentsData, rentalsData] = await Promise.all([
        listManagedPayments(),
        listManagedRentals(),
      ]);
      setPayments(paymentsData);
      setRentals(rentalsData);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load payment records. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "LANDLORD") {
      void load();
    }
  }, [authLoading, user?.role, load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      if (statusFilter !== "ALL" && payment.status !== statusFilter) {
        return false;
      }
      if (!term) return true;
      return [
        payment.paymentReference,
        payment.providerReference,
        payment.tenant?.fullName,
        payment.property?.title,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [payments, statusFilter, search]);

  const stats = useMemo(() => {
    const successful = payments.filter((p) => p.status === "SUCCESSFUL");
    return {
      total: payments.length,
      successful: successful.length,
      pending: payments.filter((p) => p.status === "PENDING").length,
      failed: payments.filter((p) => p.status === "FAILED").length,
      collected: successful.reduce((sum, p) => sum + p.amount, 0),
    };
  }, [payments]);

  // Only non-terminated rentals can receive new payment records.
  const payableRentals = useMemo(
    () => rentals.filter((r) => r.status !== "TERMINATED"),
    [rentals]
  );

  function openDialog() {
    setFormError(null);
    setForm({
      rentalId: payableRentals[0]?.id ?? "",
      amount: "",
      purpose: "RENT",
      status: "SUCCESSFUL",
      provider: "OFFLINE",
      providerReference: "",
      paidAt: "",
      note: "",
    });
    setDialogOpen(true);
  }

  async function handleRecord() {
    if (submitting) return;
    const amount = Number(form.amount);
    if (!form.rentalId) {
      setFormError("Select a rental agreement.");
      return;
    }
    if (!Number.isFinite(amount) || amount < 1) {
      setFormError("Enter a valid amount greater than zero.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await recordPayment({
        rentalId: form.rentalId,
        amount,
        purpose: form.purpose,
        status: form.status,
        provider: form.provider,
        providerReference: form.providerReference.trim() || undefined,
        paidAt: form.paidAt || undefined,
        note: form.note.trim() || undefined,
      });
      setDialogOpen(false);
      setNotice("Payment recorded successfully.");
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Unable to record the payment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <DashboardShell
        title="Payments"
        description="Track rent payments collected across your properties."
        role="LANDLORD"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-24 rounded-2xl bg-[#0F0F10]" />
          <div className="h-72 rounded-2xl bg-[#0F0F10]" />
        </div>
      </DashboardShell>
    );
  }

  if (!user || user.role !== "LANDLORD") {
    return (
      <DashboardShell
        title="Payments"
        description="Track rent payments collected across your properties."
        role="LANDLORD"
      >
        <div className={`${cardClass} px-6 py-16 text-center`}>
          <CreditCard className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            Landlord account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Sign in with a landlord account to view payments.
          </p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Payments"
      description="Track rent payments collected across your properties."
      role="LANDLORD"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard/landlord"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-white"
          >
            <ArrowLeft size={13} />
            Back to overview
          </Link>
          <button
            type="button"
            onClick={openDialog}
            disabled={payableRentals.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} />
            Record payment
          </button>
        </div>

        {payableRentals.length === 0 && !loading && (
          <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-zinc-500">
            You need an active rental agreement before you can record a
            payment. Create a tenancy under Tenants first.
          </p>
        )}

        {error && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-200 transition hover:bg-red-500/10"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        )}

        {notice && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-300/70 hover:text-emerald-200"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total payments",
              value: stats.total,
              icon: CreditCard,
            },
            {
              label: "Successful",
              value: stats.successful,
              icon: CheckCircle2,
            },
            { label: "Pending", value: stats.pending, icon: Clock },
            { label: "Failed", value: stats.failed, icon: XCircle },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className={`${cardClass} p-5`}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-500">{label}</p>
                <Icon size={18} className="text-blue-500" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-white">{value}</p>
            </div>
          ))}
        </div>

        <div className={`${cardClass} flex items-center gap-3 px-5 py-4`}>
          <Wallet size={18} className="shrink-0 text-emerald-400" />
          <p className="text-sm text-zinc-300">
            Total successfully collected:{" "}
            <span className="font-bold text-white">
              ₦{stats.collected.toLocaleString()}
            </span>
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === value
                    ? "border-[#3B82F6] bg-[#2563EB]/15 text-blue-300"
                    : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative lg:w-80">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, tenant or property..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        {/* Payment list */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={`${cardClass} h-28 animate-pulse`} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
              <Wallet size={24} className="text-zinc-600" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-white">
              {payments.length === 0
                ? "No payments recorded"
                : "No payments match your filters"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
              {payments.length === 0
                ? "Payments settled offline (cash, bank transfer) can be recorded against a rental agreement. Online payment collection is not yet available."
                : "Try adjusting your status filter or search."}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((payment) => (
              <li key={payment.id} className={`${cardClass} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                      <Landmark size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          ₦{payment.amount.toLocaleString()}
                        </h3>
                        <StatusPill status={payment.status} />
                      </div>
                      <p className="mt-1 text-xs text-zinc-500">
                        {PURPOSE_LABELS[payment.purpose]} ·{" "}
                        {PROVIDER_LABELS[payment.provider]}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                        <span className="flex items-center gap-1">
                          <UserRound size={11} />
                          {payment.tenant?.fullName ?? "Tenant"}
                        </span>
                        <span className="font-mono text-[11px]">
                          {payment.paymentReference}
                        </span>
                        <span className="flex items-center gap-1">
                          <CalendarDays size={11} />
                          {formatDate(payment.paidAt ?? payment.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {payment.property && (
                  <Link
                    href={`/properties/${payment.property.slug}`}
                    className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/5 bg-black/30 px-4 py-3 transition hover:border-[#3B82F6]/40"
                  >
                    <Building2 size={15} className="shrink-0 text-[#60A5FA]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {payment.property.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                        <MapPin size={10} />
                        {payment.property.town}
                      </p>
                    </div>
                  </Link>
                )}

                {(payment.providerReference || payment.note) && (
                  <div className="mt-3 space-y-1 rounded-xl border border-white/5 bg-black/30 px-4 py-3 text-[11px] text-zinc-500">
                    {payment.providerReference && (
                      <p>
                        Provider reference:{" "}
                        <span className="font-mono text-zinc-400">
                          {payment.providerReference}
                        </span>
                      </p>
                    )}
                    {payment.note && <p>Note: {payment.note}</p>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Record payment dialog */}
      {dialogOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Record payment"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => !submitting && setDialogOpen(false)}
            className="absolute inset-0"
          />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0A0A0A] p-6">
            <h2 className="text-lg font-bold text-white">Record payment</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Record a payment that has already been settled offline. This does
              not charge the tenant — online collection is not yet available.
            </p>

            {formError && (
              <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {formError}
              </p>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Rental agreement
                </label>
                <select
                  value={form.rentalId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, rentalId: e.target.value }))
                  }
                  className={inputClass}
                >
                  {payableRentals.map((rental) => (
                    <option key={rental.id} value={rental.id}>
                      {rental.agreementReference} —{" "}
                      {rental.tenant?.fullName ?? "Tenant"} (
                      {rental.property?.title ?? "Property"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Amount (₦)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.amount}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, amount: e.target.value }))
                    }
                    placeholder="e.g. 150000"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Purpose
                  </label>
                  <select
                    value={form.purpose}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        purpose: e.target.value as PaymentPurpose,
                      }))
                    }
                    className={inputClass}
                  >
                    {PAYMENT_PURPOSES.map((p) => (
                      <option key={p} value={p}>
                        {PURPOSE_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as PaymentStatus,
                      }))
                    }
                    className={inputClass}
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.charAt(0) + s.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Method
                  </label>
                  <select
                    value={form.provider}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        provider: e.target.value as PaymentProvider,
                      }))
                    }
                    className={inputClass}
                  >
                    {PAYMENT_PROVIDERS.map((p) => (
                      <option key={p} value={p}>
                        {PROVIDER_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Payment date
                  </label>
                  <input
                    type="date"
                    value={form.paidAt}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, paidAt: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Reference (optional)
                  </label>
                  <input
                    value={form.providerReference}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        providerReference: e.target.value,
                      }))
                    }
                    placeholder="Bank transfer ref, receipt no."
                    maxLength={200}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Note (optional)
                </label>
                <input
                  value={form.note}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, note: e.target.value }))
                  }
                  maxLength={1000}
                  placeholder="e.g. Paid in cash at office"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                disabled={submitting}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRecord()}
                disabled={submitting}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                Record payment
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
