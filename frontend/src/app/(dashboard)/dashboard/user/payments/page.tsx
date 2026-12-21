"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Landmark,
  MapPin,
  RefreshCw,
  Search,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  listMyPayments,
  type Payment,
  type PaymentProvider,
  type PaymentPurpose,
  type PaymentStatus,
} from "@/lib/payments";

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

function formatDateTime(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export default function UserPaymentsPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Payment | null>(null);

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || user.role !== "USER" || !accessToken) {
      setPayments([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      setPayments(await listMyPayments());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your payment history. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, user, accessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    return {
      total: payments.length,
      successful: payments.filter((p) => p.status === "SUCCESSFUL")
        .length,
      pending: payments.filter((p) => p.status === "PENDING").length,
      failed: payments.filter((p) => p.status === "FAILED").length,
      totalPaid: payments
        .filter((p) => p.status === "SUCCESSFUL")
        .reduce((sum, p) => sum + p.amount, 0),
    };
  }, [payments]);

  // Status filter + search run locally over the loaded records.
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      if (
        statusFilter !== "ALL" &&
        payment.status !== statusFilter
      ) {
        return false;
      }
      if (!term) return true;
      return [
        payment.property?.title,
        payment.property?.town,
        payment.owner?.fullName,
        payment.paymentReference,
        payment.providerReference,
        PURPOSE_LABELS[payment.purpose],
      ].some((field) => field?.toLowerCase().includes(term));
    });
  }, [payments, statusFilter, search]);

  const hasActiveFilters = statusFilter !== "ALL" || search !== "";

  function applySearch() {
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("ALL");
  }

  if (authLoading) {
    return (
      <DashboardShell
        title="Payments"
        description="Review your rent payments and keep track of your transaction history."
        role="USER"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-24 rounded-2xl bg-[#0F0F10]" />
          <div className="h-72 rounded-2xl bg-[#0F0F10]" />
        </div>
      </DashboardShell>
    );
  }

  if (!user || user.role !== "USER") {
    return (
      <DashboardShell
        title="Payments"
        description="Review your rent payments and keep track of your transaction history."
        role="USER"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
          <CreditCard className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            House seeker account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Please sign in with a house seeker account to view your
            payments.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Sign in
            <ArrowRight size={16} />
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const summaryCards = [
    { label: "Total Payments", value: stats.total, icon: CreditCard },
    { label: "Successful", value: stats.successful, icon: CheckCircle2 },
    { label: "Pending", value: stats.pending, icon: Clock },
    { label: "Failed", value: stats.failed, icon: XCircle },
  ];

  return (
    <DashboardShell
      title="Payments"
      description="Review your rent payments and keep track of your transaction history."
      role="USER"
    >
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className={`${cardClass} p-5`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">{card.label}</p>
                  <Icon className="h-4 w-4 text-blue-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {card.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* Total paid banner */}
        {stats.totalPaid > 0 && (
          <div className={`${cardClass} flex items-center gap-4 p-5`}>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
              <Wallet className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-zinc-400">
                Total successfully paid
              </p>
              <p className="mt-0.5 text-xl font-bold text-white">
                {formatNaira(stats.totalPaid)}
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className={`${cardClass} p-4`}>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applySearch();
                }}
                placeholder="Search by property, reference or purpose..."
                aria-label="Search payments"
                className={`${inputClass} pl-10`}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                aria-label="Filter payments"
                className={`${inputClass} sm:w-44`}
              >
                {FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={applySearch}
                className="rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Search
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-zinc-600">
            Filters apply to your loaded payment records.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4"
          >
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-red-200 underline"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Loading */}
        {isLoading && !error && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
              />
            ))}
          </div>
        )}

        {/* List */}
        {!isLoading && !error && filtered.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((payment) => {
              const property = payment.property;
              const cover = property?.images?.[0];

              return (
                <article
                  key={payment.id}
                  className={`${cardClass} overflow-hidden transition hover:border-zinc-700/60`}
                >
                  <div className="relative h-36 bg-zinc-900">
                    {cover ? (
                      <img
                        src={cover}
                        alt={property?.title ?? "Property"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Building2 className="h-9 w-9 text-zinc-700" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <StatusPill status={payment.status} />
                    </div>
                    <div className="absolute bottom-3 right-3 rounded-lg bg-black/70 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
                      {formatNaira(payment.amount)}
                    </div>
                  </div>

                  <div className="p-5">
                    <h3 className="truncate text-base font-bold text-white">
                      {property?.title ?? "Property unavailable"}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {property?.town ?? "—"}
                    </p>

                    <div className="mt-3 space-y-1 border-t border-white/[0.06] pt-3 text-xs text-zinc-500">
                      <p className="font-semibold text-zinc-300">
                        {PURPOSE_LABELS[payment.purpose]}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-mono">
                          {payment.paymentReference}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        {formatDateTime(payment.paidAt ?? payment.createdAt)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Landmark className="h-3.5 w-3.5 shrink-0" />
                        {PROVIDER_LABELS[payment.provider]}
                      </p>
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => setSelected(payment)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-blue-500/50 hover:text-blue-300"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View details
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Empty */}
        {!isLoading && !error && filtered.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
            {payments.length === 0 ? (
              <>
                <CreditCard className="mx-auto text-zinc-500" size={40} />
                <h2 className="mt-5 text-xl font-bold text-white">
                  No payments yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                  Your confirmed rent payment records will appear here.
                </p>
                <Link
                  href="/dashboard/user/rentals"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-600 hover:text-white"
                >
                  View my rentals
                  <ArrowRight size={16} />
                </Link>
              </>
            ) : (
              <>
                <Search className="mx-auto text-zinc-500" size={36} />
                <h2 className="mt-5 text-xl font-bold text-white">
                  No payments match your filters
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                  Try adjusting your search or status filter.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-600 hover:text-white"
                >
                  Reset filters
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Detail dialog */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Payment ${selected.paymentReference}`}
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Payment details
                </h2>
                <p className="mt-0.5 font-mono text-xs text-zinc-500">
                  {selected.paymentReference}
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

            <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
              <div className="flex items-center justify-between">
                <StatusPill status={selected.status} />
                <span className="text-xl font-bold text-white">
                  {formatNaira(selected.amount)}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white">
                  {selected.property?.title ?? "Property unavailable"}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500">
                  <MapPin className="h-4 w-4" />
                  {selected.property?.town ?? "—"}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Purpose</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {PURPOSE_LABELS[selected.purpose]}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Method</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {PROVIDER_LABELS[selected.provider]}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Payment date</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDateTime(selected.paidAt ?? selected.createdAt)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Recorded</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDate(selected.createdAt)}
                  </dd>
                </div>
                {selected.owner && (
                  <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                    <dt className="text-xs text-zinc-500">Received by</dt>
                    <dd className="mt-1 font-semibold text-white">
                      {selected.owner.fullName}
                    </dd>
                  </div>
                )}
                {selected.providerReference && (
                  <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                    <dt className="text-xs text-zinc-500">
                      Transfer / external ref
                    </dt>
                    <dd className="mt-1 break-all font-mono text-xs font-semibold text-white">
                      {selected.providerReference}
                    </dd>
                  </div>
                )}
              </dl>

              {selected.status === "PENDING" && (
                <p className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs leading-5 text-amber-200/90">
                  <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  This payment is pending confirmation by the property
                  owner.
                </p>
              )}

              {selected.note && (
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Note
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {selected.note}
                  </p>
                </div>
              )}

              <p className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3 text-xs leading-5 text-zinc-500">
                Payments on RentMe Osun are recorded by your landlord or
                agent after funds are received. Online card payments are
                not yet available — always confirm payment details
                directly with the property owner.
              </p>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
