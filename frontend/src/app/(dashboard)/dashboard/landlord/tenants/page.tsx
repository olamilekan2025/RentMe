"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Home,
  Loader2,
  MapPin,
  RefreshCw,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  listManagedRentals,
  terminateRental,
  type DerivedRentalStatus,
  type Rental,
} from "@/lib/rentals";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | DerivedRentalStatus;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRING_SOON", label: "Expiring soon" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "EXPIRED", label: "Expired" },
  { value: "TERMINATED", label: "Terminated" },
];

const PERIOD_LABELS: Record<string, string> = {
  MONTHLY: "/month",
  QUARTERLY: "/quarter",
  YEARLY: "/year",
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

export default function LandlordTenantsPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [rentals, setRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const [terminateTarget, setTerminateTarget] = useState<Rental | null>(null);
  const [terminateReason, setTerminateReason] = useState("");
  const [terminating, setTerminating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRentals(await listManagedRentals());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load rental agreements. Please try again."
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
    return rentals.filter((rental) => {
      if (statusFilter !== "ALL" && rental.derivedStatus !== statusFilter) {
        return false;
      }
      if (!term) return true;
      return [
        rental.agreementReference,
        rental.tenant?.fullName,
        rental.property?.title,
        rental.property?.town,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rentals, statusFilter, search]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: rentals.length };
    for (const rental of rentals) {
      map[rental.derivedStatus] = (map[rental.derivedStatus] ?? 0) + 1;
    }
    return map;
  }, [rentals]);

  async function handleTerminate() {
    if (!terminateTarget || terminating) return;
    setTerminating(true);
    setActionError(null);
    try {
      const updated = await terminateRental(
        terminateTarget.id,
        terminateReason.trim() || undefined
      );
      setRentals((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setNotice(
        `Rental agreement ${updated.agreementReference} has been terminated.`
      );
      setTerminateTarget(null);
      setTerminateReason("");
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Unable to terminate this rental. Please try again."
      );
    } finally {
      setTerminating(false);
    }
  }

  if (authLoading) {
    return (
      <DashboardShell
        title="Tenants"
        description="Manage tenancy agreements across your properties."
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
        title="Tenants"
        description="Manage tenancy agreements across your properties."
        role="LANDLORD"
      >
        <div className={`${cardClass} px-6 py-16 text-center`}>
          <Home className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            Landlord account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Sign in with a landlord account to manage tenants.
          </p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Tenants"
      description="Manage tenancy agreements across your properties."
      role="LANDLORD"
    >
      <div className="space-y-6">
        <Link
          href="/dashboard/landlord"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-white"
        >
          <ArrowLeft size={13} />
          Back to overview
        </Link>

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
                <span className="ml-1.5 text-zinc-500">
                  {counts[value] ?? 0}
                </span>
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tenant, property or agreement..."
            className={`${inputClass} lg:w-80`}
          />
        </div>

        {/* Rental list */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className={`${cardClass} h-36 animate-pulse`}
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
              <UserRound size={24} className="text-zinc-600" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-white">
              {rentals.length === 0
                ? "No tenants yet"
                : "No agreements match your filters"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
              {rentals.length === 0
                ? "Tenancy agreements are recorded by the property owner once a tenant has been confirmed. Approved rental applications alone do not create a tenancy."
                : "Try adjusting your status filter or search."}
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {filtered.map((rental) => (
              <li key={rental.id} className={`${cardClass} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-sm font-bold text-blue-400">
                      {(rental.tenant?.fullName ?? "T")
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          {rental.tenant?.fullName ?? "Unknown tenant"}
                        </h3>
                        <StatusPill status={rental.derivedStatus} />
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-zinc-500">
                        {rental.agreementReference}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                        <span className="flex items-center gap-1">
                          <Wallet size={11} />
                          ₦{rental.rentAmount.toLocaleString()}
                          {PERIOD_LABELS[rental.rentPeriod] ?? ""}
                        </span>
                        <span className="flex items-center gap-1">
                          <CalendarDays size={11} />
                          {formatDate(rental.startDate)} –{" "}
                          {formatDate(rental.endDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {rental.derivedStatus !== "TERMINATED" && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setTerminateTarget(rental);
                      }}
                      className="rounded-lg border border-red-500/30 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/10"
                    >
                      Terminate
                    </button>
                  )}
                </div>

                {rental.property && (
                  <Link
                    href={`/properties/${rental.property.slug}`}
                    className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/5 bg-black/30 px-4 py-3 transition hover:border-[#3B82F6]/40"
                  >
                    <Building2 size={15} className="shrink-0 text-[#60A5FA]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {rental.property.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                        <MapPin size={10} />
                        {rental.property.town}
                      </p>
                    </div>
                  </Link>
                )}

                {rental.securityDeposit ? (
                  <p className="mt-3 text-[11px] text-zinc-500">
                    Security deposit: ₦
                    {rental.securityDeposit.toLocaleString()}
                  </p>
                ) : null}
                {rental.status === "TERMINATED" && rental.terminationReason && (
                  <p className="mt-3 rounded-lg border border-white/5 bg-black/30 px-3 py-2 text-[11px] text-zinc-500">
                    Termination reason: {rental.terminationReason}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Terminate dialog */}
      {terminateTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Terminate rental agreement"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => !terminating && setTerminateTarget(null)}
            className="absolute inset-0"
          />
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6">
            <h2 className="text-lg font-bold text-white">
              Terminate {terminateTarget.agreementReference}?
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {terminateTarget.tenant?.fullName ?? "This tenant"} will no
              longer be bound by this agreement. This cannot be undone.
            </p>
            {actionError && (
              <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {actionError}
              </p>
            )}
            <label className="mt-4 block text-xs font-medium text-zinc-400">
              Reason (optional)
              <input
                value={terminateReason}
                onChange={(e) => setTerminateReason(e.target.value)}
                maxLength={1000}
                placeholder="e.g. End of tenancy period"
                className={`${inputClass} mt-1.5`}
              />
            </label>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setTerminateTarget(null)}
                disabled={terminating}
                className="h-10 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleTerminate()}
                disabled={terminating}
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
              >
                {terminating && <Loader2 size={15} className="animate-spin" />}
                Terminate
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
