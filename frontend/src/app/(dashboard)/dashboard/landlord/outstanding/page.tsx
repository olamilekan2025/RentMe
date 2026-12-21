"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  Building2,
  CalendarClock,
  ChevronRight,
  RefreshCw,
  Search,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import { listManagedPayments, type Payment } from "@/lib/payments";
import {
  computeRentalArrears,
  matchesArrearsFilter,
  type ArrearsFilter,
  type RentalArrears,
} from "@/lib/rent-arrears";
import { listManagedRentals, type Rental } from "@/lib/rentals";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

interface ArrearsRow {
  rental: Rental;
  arrears: RentalArrears;
  payments: Payment[];
}

const FILTERS: Array<{ value: ArrearsFilter; label: string }> = [
  { value: "ALL", label: "All outstanding" },
  { value: "PARTIAL", label: "Partially paid" },
  { value: "UNPAID", label: "Fully unpaid" },
  { value: "OVERDUE", label: "Overdue" },
];

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  SUCCESSFUL: "Successful",
  PENDING: "Pending",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

const PAYMENT_PURPOSE_LABELS: Record<string, string> = {
  RENT: "Rent",
  SECURITY_DEPOSIT: "Security deposit",
  SERVICE_FEE: "Service fee",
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

export default function LandlordOutstandingPage() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ArrearsFilter>("ALL");
  const [propertyFilter, setPropertyFilter] = useState("ALL");
  const [selected, setSelected] = useState<ArrearsRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rents, pays] = await Promise.all([
        listManagedRentals(),
        listManagedPayments(),
      ]);
      setRentals(rents);
      setPayments(pays);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load rent records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo<ArrearsRow[]>(() => {
    return rentals
      .map((rental) => ({
        rental,
        arrears: computeRentalArrears(rental, payments),
        payments: payments.filter((payment) => payment.rental === rental.id),
      }))
      .filter((row) => row.arrears.balance > 0)
      .sort((a, b) => b.arrears.balance - a.arrears.balance);
  }, [rentals, payments]);

  const stats = useMemo(() => {
    const totalOutstanding = rows.reduce((sum, r) => sum + r.arrears.balance, 0);
    return {
      totalOutstanding,
      tenants: rows.length,
      partial: rows.filter((r) => r.arrears.hasPartialPayment).length,
      unpaid: rows.filter((r) => r.arrears.isFullyUnpaid).length,
      overdue: rows.filter((r) => r.arrears.isOverdue).length,
    };
  }, [rows]);

  const properties = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of rows) {
      if (row.rental.property?.id) {
        map.set(row.rental.property.id, row.rental.property.title);
      }
    }
    return Array.from(map.entries());
  }, [rows]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (!matchesArrearsFilter(row.arrears, filter)) return false;
      if (
        propertyFilter !== "ALL" &&
        row.rental.property?.id !== propertyFilter
      ) {
        return false;
      }
      if (!term) return true;
      return [
        row.rental.tenant?.fullName ?? "",
        row.rental.property?.title ?? "",
        row.rental.agreementReference,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [rows, filter, propertyFilter, search]);

  return (
    <DashboardShell
      title="Outstanding Rent"
      description="Track unpaid and partially paid rent across your tenancies. Amounts due are calculated from each agreement's rent periods; only successful rent payments are counted."
      role="LANDLORD"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {[
            {
              label: "Total outstanding",
              value: formatNaira(stats.totalOutstanding),
              icon: Wallet,
            },
            { label: "Tenants with balance", value: stats.tenants },
            { label: "Partially paid", value: stats.partial },
            { label: "Fully unpaid", value: stats.unpaid },
            { label: "Overdue", value: stats.overdue },
          ].map((card) => (
            <div key={card.label} className={`${cardClass} p-4`}>
              <p className="text-xs text-zinc-500">{card.label}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-white">
                {"icon" in card && card.icon ? (
                  <card.icon size={16} className="text-blue-400" />
                ) : null}
                {card.value}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tenant, property or agreement…"
              className={`${inputClass} pl-9`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                  filter === option.value
                    ? "border-blue-500/60 bg-blue-500/10 text-blue-300"
                    : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
                }`}
              >
                {option.label}
              </button>
            ))}
            <select
              value={propertyFilter}
              onChange={(event) => setPropertyFilter(event.target.value)}
              className="rounded-lg border border-zinc-700/50 bg-black/50 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-blue-500/50"
              aria-label="Filter by property"
            >
              <option value="ALL">All properties</option>
              {properties.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
            <button
              onClick={() => void load()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-xs text-zinc-300 transition hover:border-white/20 hover:text-white"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className={`${cardClass} h-24 animate-pulse`} />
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
            <Banknote className="text-zinc-600" size={32} />
            <p className="text-sm text-zinc-400">
              {rows.length === 0
                ? "No outstanding rent — every tenancy is fully paid up for the periods that have started."
                : "No records match your filters."}
            </p>
          </div>
        ) : (
          <div className={`${cardClass} divide-y divide-white/[0.06]`}>
            {filtered.map((row) => {
              const { rental, arrears } = row;
              return (
                <button
                  key={rental.id}
                  onClick={() => setSelected(row)}
                  className="flex w-full flex-col gap-3 px-5 py-4 text-left transition hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-white">
                        {rental.tenant?.fullName ?? "Tenant"}
                      </p>
                      <StatusPill status={rental.derivedStatus} />
                      {arrears.isOverdue && (
                        <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-300">
                          Overdue
                        </span>
                      )}
                      {arrears.hasPartialPayment && (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                          Partially paid
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {rental.property?.title ?? "Property"} ·{" "}
                      {rental.agreementReference}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-600">
                      {arrears.chargeablePeriods} period
                      {arrears.chargeablePeriods === 1 ? "" : "s"} due · Rent{" "}
                      {formatNaira(arrears.rentAmount)}/
                      {arrears.rentPeriod.toLowerCase()} ·{" "}
                      {formatDate(rental.startDate)} →{" "}
                      {formatDate(rental.endDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-5 sm:gap-7">
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wide text-zinc-600">
                        Balance
                      </p>
                      <p className="text-base font-bold text-red-300">
                        {formatNaira(arrears.balance)}
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-[10px] uppercase tracking-wide text-zinc-600">
                        Paid
                      </p>
                      <p className="text-sm text-zinc-300">
                        {formatNaira(arrears.totalPaid)}
                      </p>
                    </div>
                    <ChevronRight size={16} className="text-zinc-600" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Outstanding rent details"
            className={`${cardClass} flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <UserRound size={18} className="text-blue-400" />
                  {selected.rental.tenant?.fullName ?? "Tenant"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {selected.rental.property?.title ?? "Property"} ·{" "}
                  {selected.rental.agreementReference}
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

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Rent", `${formatNaira(selected.arrears.rentAmount)}/${selected.arrears.rentPeriod.toLowerCase()}`],
                  ["Periods due", String(selected.arrears.chargeablePeriods)],
                  ["Amount paid", formatNaira(selected.arrears.totalPaid)],
                  ["Balance", formatNaira(selected.arrears.balance)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/[0.07] bg-black/40 px-3 py-2.5"
                  >
                    <p className="text-[10px] uppercase tracking-wide text-zinc-600">
                      {label}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-white">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={selected.rental.derivedStatus} />
                {selected.arrears.isOverdue && (
                  <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-300">
                    Overdue period(s)
                  </span>
                )}
                <span className="text-[11px] text-zinc-600">
                  {formatDate(selected.rental.startDate)} →{" "}
                  {formatDate(selected.rental.endDate)}
                  {selected.rental.terminationReason
                    ? ` · Terminated: ${selected.rental.terminationReason}`
                    : ""}
                </span>
              </div>

              {selected.arrears.chargeablePeriods > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    <CalendarClock size={14} className="text-blue-400" />
                    Billing periods
                  </h3>
                  <p className="mt-1 text-[11px] text-zinc-600">
                    Rent becomes due at the start of each period. A period is
                    overdue once it has ended with rent unpaid.
                  </p>
                  <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {selected.arrears.periods
                      .filter((period) => period.chargeable)
                      .slice(-12)
                      .map((period) => (
                        <div
                          key={period.index}
                          className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/30 px-3 py-2 text-xs"
                        >
                          <span className="text-zinc-400">
                            Period {period.index + 1} ·{" "}
                            {formatDate(period.start.toISOString())} →{" "}
                            {formatDate(period.end.toISOString())}
                          </span>
                          <span
                            className={`font-medium ${
                              period.fullyPaid
                                ? "text-emerald-300"
                                : period.overdue
                                  ? "text-red-300"
                                  : "text-amber-300"
                            }`}
                          >
                            {period.fullyPaid
                              ? "Paid"
                              : period.partiallyPaid
                                ? "Partially paid"
                                : period.overdue
                                  ? "Overdue"
                                  : "Due"}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Building2 size={14} className="text-blue-400" />
                  Payment history
                </h3>
                {selected.payments.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-white/[0.07] bg-black/40 px-3 py-2.5 text-xs text-zinc-500">
                    No payments recorded against this agreement.
                  </p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {selected.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/30 px-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-zinc-200">
                            {formatNaira(payment.amount)} ·{" "}
                            {PAYMENT_PURPOSE_LABELS[payment.purpose] ??
                              payment.purpose}
                          </p>
                          <p className="text-zinc-500">
                            {payment.paymentReference} ·{" "}
                            {formatDate(payment.paidAt ?? payment.createdAt)}
                            {payment.providerReference
                              ? ` · Ref ${payment.providerReference}`
                              : ""}
                          </p>
                        </div>
                        <StatusPill status={payment.status} />
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-[11px] text-zinc-600">
                  Only successful payments marked as rent count toward the
                  balance. {PAYMENT_STATUS_LABELS.PENDING} payments are not
                  treated as received; deposits, service fees and other
                  purposes are excluded.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
              <Link
                href="/dashboard/landlord/tenants"
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300 transition hover:text-white"
              >
                View tenancy
              </Link>
              <Link
                href="/dashboard/landlord/payments"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
              >
                Record payment
              </Link>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
