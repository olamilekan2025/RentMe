"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  Eye,
  Home,
  KeyRound,
  MapPin,
  RefreshCw,
  Search,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import { listMyApplications } from "@/lib/applications";
import {
  listMyRentals,
  type DerivedRentalStatus,
  type Rental,
  type RentPeriod,
} from "@/lib/rentals";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | "ACTIVE" | "UPCOMING" | "EXPIRED" | "TERMINATED";

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All rentals" },
  { value: "ACTIVE", label: "Active" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "EXPIRED", label: "Expired" },
  { value: "TERMINATED", label: "Terminated" },
];

const ACTIVE_DERIVED: DerivedRentalStatus[] = ["ACTIVE", "EXPIRING_SOON"];
const EXPIRING_SOON_DAYS = 60;

const PERIOD_LABELS: Record<RentPeriod, string> = {
  MONTHLY: "/month",
  QUARTERLY: "/3 months",
  YEARLY: "/year",
};

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatRent(amount?: number, period?: RentPeriod) {
  if (!amount) return null;
  const suffix = period ? PERIOD_LABELS[period] : "";
  return `₦${amount.toLocaleString("en-NG")}${suffix}`;
}

function daysUntil(value: string) {
  return Math.ceil(
    (new Date(value).getTime() - Date.now()) / (24 * 60 * 60 * 1000)
  );
}

function statusLabel(status: DerivedRentalStatus) {
  return status.replace(/_/g, " ");
}

export default function UserRentalsPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth();

  const [rentals, setRentals] = useState<Rental[]>([]);
  const [hasApprovedApplications, setHasApprovedApplications] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Rental | null>(null);

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || user.role !== "USER" || !accessToken) {
      setRentals([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const [rentalList, applications] = await Promise.all([
        listMyRentals(),
        // Used only to show an honest note when applications were
        // approved but no tenancy exists yet. Failure is non-fatal.
        listMyApplications().catch(() => []),
      ]);
      setRentals(rentalList);
      setHasApprovedApplications(
        applications.some((a) => a.status === "APPROVED")
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your rentals. Please try again."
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
      total: rentals.length,
      active: rentals.filter((r) =>
        ACTIVE_DERIVED.includes(r.derivedStatus)
      ).length,
      expiring: rentals.filter(
        (r) =>
          r.derivedStatus === "EXPIRING_SOON" ||
          (r.derivedStatus === "ACTIVE" &&
            daysUntil(r.endDate) <= EXPIRING_SOON_DAYS)
      ).length,
      expired: rentals.filter((r) => r.derivedStatus === "EXPIRED")
        .length,
    };
  }, [rentals]);

  // Status filter + search run locally over the loaded records.
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rentals.filter((rental) => {
      if (statusFilter === "ACTIVE") {
        if (!ACTIVE_DERIVED.includes(rental.derivedStatus)) return false;
      } else if (
        statusFilter !== "ALL" &&
        rental.derivedStatus !== statusFilter
      ) {
        return false;
      }
      if (!term) return true;
      return [
        rental.property?.title,
        rental.property?.town,
        rental.property?.address,
        rental.owner?.fullName,
        rental.agreementReference,
      ].some((field) => field?.toLowerCase().includes(term));
    });
  }, [rentals, statusFilter, search]);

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
        title="My Rentals"
        description="Manage your current and previous rental agreements in one place."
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
        title="My Rentals"
        description="Manage your current and previous rental agreements in one place."
        role="USER"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
          <Home className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            House seeker account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Please sign in with a house seeker account to view your
            rentals.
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
    { label: "Total Rentals", value: stats.total, icon: Home },
    { label: "Active Rentals", value: stats.active, icon: CheckCircle2 },
    { label: "Upcoming Expirations", value: stats.expiring, icon: CalendarDays },
    { label: "Expired", value: stats.expired, icon: Wallet },
  ];

  return (
    <DashboardShell
      title="My Rentals"
      description="Manage your current and previous rental agreements in one place."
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
                placeholder="Search by property, location, reference or landlord..."
                aria-label="Search rentals"
                className={`${inputClass} pl-10`}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                aria-label="Filter rentals"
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
            Filters apply to your loaded rental agreements.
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
                className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
              />
            ))}
          </div>
        )}

        {/* List */}
        {!isLoading && !error && filtered.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((rental) => {
              const property = rental.property;
              const cover = property?.images?.[0];

              return (
                <article
                  key={rental.id}
                  className={`${cardClass} overflow-hidden transition hover:border-zinc-700/60`}
                >
                  <div className="relative h-40 bg-zinc-900">
                    {cover ? (
                      <img
                        src={cover}
                        alt={property?.title ?? "Property"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Building2 className="h-10 w-10 text-zinc-700" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <StatusPill status={rental.derivedStatus} />
                    </div>
                    {rental.derivedStatus === "EXPIRING_SOON" && (
                      <div className="absolute right-3 top-3">
                        <span className="rounded-full border border-amber-500/40 bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          {daysUntil(rental.endDate)} days left
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <h3 className="truncate text-base font-bold text-white">
                      {property?.title ?? "Property unavailable"}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {property?.town ?? "—"}
                      {property?.type ? ` · ${property.type}` : ""}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                      <span className="font-semibold text-zinc-200">
                        {formatRent(rental.rentAmount, rental.rentPeriod)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3.5 w-3.5" />
                        {property?.bedrooms ?? "—"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Bath className="h-3.5 w-3.5" />
                        {property?.bathrooms ?? "—"}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1 border-t border-white/[0.06] pt-3 text-xs text-zinc-500">
                      <p className="flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-mono">
                          {rental.agreementReference}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                        {formatDate(rental.startDate)} →{" "}
                        {formatDate(rental.endDate)}
                      </p>
                      {rental.owner && (
                        <p className="flex items-center gap-1.5">
                          <UserRound className="h-3.5 w-3.5 shrink-0" />
                          {rental.owner.fullName}
                          {rental.owner.role === "AGENT"
                            ? " (Agent)"
                            : " (Landlord)"}
                        </p>
                      )}
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => setSelected(rental)}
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
            {rentals.length === 0 ? (
              <>
                <Home className="mx-auto text-zinc-500" size={40} />
                <h2 className="mt-5 text-xl font-bold text-white">
                  No rentals yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                  Once your rental agreement is confirmed, your property
                  and tenancy details will appear here.
                </p>
                {hasApprovedApplications && (
                  <p className="mx-auto mt-3 max-w-md rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3 text-xs leading-5 text-blue-200/80">
                    You have approved rental applications. An approval
                    does not automatically start a tenancy — your
                    landlord or agent will confirm the rental agreement,
                    and it will appear here once established.
                  </p>
                )}
                <Link
                  href="/properties"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Browse Properties
                  <ArrowRight size={16} />
                </Link>
              </>
            ) : (
              <>
                <Search className="mx-auto text-zinc-500" size={36} />
                <h2 className="mt-5 text-xl font-bold text-white">
                  No rentals match your filters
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
            aria-label={`Rental agreement ${selected.agreementReference}`}
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Rental agreement
                </h2>
                <p className="mt-0.5 font-mono text-xs text-zinc-500">
                  {selected.agreementReference}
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
                <StatusPill status={selected.derivedStatus} />
                <span className="text-xs text-zinc-500">
                  {statusLabel(selected.derivedStatus)}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white">
                  {selected.property?.title ?? "Property unavailable"}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500">
                  <MapPin className="h-4 w-4" />
                  {selected.property?.town ?? "—"}
                  {selected.property?.address
                    ? ` · ${selected.property.address}`
                    : ""}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                  {selected.property?.type && (
                    <span>{selected.property.type}</span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <BedDouble className="h-3.5 w-3.5" />
                    {selected.property?.bedrooms ?? "—"} beds
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Bath className="h-3.5 w-3.5" />
                    {selected.property?.bathrooms ?? "—"} baths
                  </span>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Rent</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatRent(selected.rentAmount, selected.rentPeriod)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Security deposit</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {selected.securityDeposit != null
                      ? `₦${selected.securityDeposit.toLocaleString("en-NG")}`
                      : "Not specified"}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Start date</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDate(selected.startDate)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">End date</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDate(selected.endDate)}
                  </dd>
                </div>
                {selected.owner && (
                  <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                    <dt className="text-xs text-zinc-500">Landlord / Agent</dt>
                    <dd className="mt-1 font-semibold text-white">
                      {selected.owner.fullName}
                    </dd>
                  </div>
                )}
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Recorded</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDate(selected.createdAt)}
                  </dd>
                </div>
              </dl>

              {selected.derivedStatus === "EXPIRING_SOON" && (
                <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs leading-5 text-amber-200/90">
                  This tenancy ends in {daysUntil(selected.endDate)} days.
                  Contact your landlord or agent to discuss renewal.
                </p>
              )}

              {selected.derivedStatus === "TERMINATED" && (
                <div className="rounded-xl border border-zinc-600/30 bg-zinc-500/5 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    Terminated
                    {selected.terminatedAt
                      ? ` on ${formatDate(selected.terminatedAt)}`
                      : ""}
                  </p>
                  {selected.terminationReason && (
                    <p className="mt-2 text-sm leading-6 text-zinc-400">
                      {selected.terminationReason}
                    </p>
                  )}
                </div>
              )}

              {selected.notes && (
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Notes
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {selected.notes}
                  </p>
                </div>
              )}

              <p className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-3 text-xs leading-5 text-zinc-500">
                Rental agreements, payments and document signing are
                managed directly with your landlord or agent. This page
                shows confirmed tenancy records only.
              </p>

              {selected.property?.status === "AVAILABLE" &&
                selected.property.slug && (
                  <Link
                    href={`/properties/${selected.property.slug}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    View property
                    <ArrowRight size={16} />
                  </Link>
                )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
