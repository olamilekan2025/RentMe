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
  ClipboardList,
  Eye,
  FileText,
  MapPin,
  RefreshCw,
  Search,
  Timer,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  ACTIVE_APPLICATION_STATUSES,
  listMyApplications,
  withdrawApplication,
  type ApplicationStatus,
  type RentalApplication,
} from "@/lib/applications";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | ApplicationStatus;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All applications" },
  { value: "PENDING", label: "Pending" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPrice(price?: number) {
  return price ? `₦${price.toLocaleString("en-NG")}/year` : null;
}

function statusLabel(status: ApplicationStatus) {
  return status.replace(/_/g, " ");
}

export default function UserApplicationsPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth();

  const [applications, setApplications] = useState<RentalApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<RentalApplication | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [withdrawError, setWithdrawError] = useState("");
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || user.role !== "USER" || !accessToken) {
      setApplications([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      setApplications(await listMyApplications());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your applications. Please try again."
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
      total: applications.length,
      pending: applications.filter((a) =>
        ACTIVE_APPLICATION_STATUSES.includes(a.status)
      ).length,
      approved: applications.filter((a) => a.status === "APPROVED").length,
      rejected: applications.filter((a) => a.status === "REJECTED").length,
    };
  }, [applications]);

  // Status filter + search run locally over the loaded records.
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applications.filter((application) => {
      if (
        statusFilter !== "ALL" &&
        application.status !== statusFilter
      ) {
        return false;
      }
      if (!term) return true;
      return [
        application.property?.title,
        application.property?.town,
        application.property?.address,
        application.owner?.fullName,
        application.reference,
      ].some((field) => field?.toLowerCase().includes(term));
    });
  }, [applications, statusFilter, search]);

  const hasActiveFilters = statusFilter !== "ALL" || search !== "";

  function applySearch() {
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("ALL");
  }

  async function handleWithdraw(application: RentalApplication) {
    setWithdrawError("");
    setWithdrawingId(application.id);
    try {
      const updated = await withdrawApplication(application.id);
      setApplications((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a))
      );
      setSelected((prev) =>
        prev && prev.id === updated.id ? updated : prev
      );
      setConfirmWithdraw(false);
    } catch (err) {
      setWithdrawError(
        err instanceof ApiError
          ? err.message
          : "Unable to withdraw this application. Please try again."
      );
    } finally {
      setWithdrawingId(null);
    }
  }

  const selectedIsActive = selected
    ? ACTIVE_APPLICATION_STATUSES.includes(selected.status)
    : false;

  if (authLoading) {
    return (
      <DashboardShell
        title="Rental Applications"
        description="Track your rental applications and stay informed about their progress."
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
        title="Rental Applications"
        description="Track your rental applications and stay informed about their progress."
        role="USER"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
          <ClipboardList className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            House seeker account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Please sign in with a house seeker account to view your
            rental applications.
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
    { label: "Total Applications", value: stats.total, icon: ClipboardList },
    { label: "Pending", value: stats.pending, icon: Timer },
    { label: "Approved", value: stats.approved, icon: CheckCircle2 },
    { label: "Rejected", value: stats.rejected, icon: FileText },
  ];

  return (
    <DashboardShell
      title="Rental Applications"
      description="Track your rental applications and stay informed about their progress."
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
                placeholder="Search by property, location, reference or owner..."
                aria-label="Search applications"
                className={`${inputClass} pl-10`}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                aria-label="Filter applications"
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
            Filters apply to your loaded applications.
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
            {filtered.map((application) => {
              const property = application.property;
              const cover = property?.images?.[0];
              const isAvailable = property?.status === "AVAILABLE";

              return (
                <article
                  key={application.id}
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
                      <StatusPill status={application.status} />
                    </div>
                    {property?.status === "RENTED" && (
                      <div className="absolute right-3 top-3">
                        <span className="rounded-full border border-zinc-600/40 bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                          No longer available
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-white">
                          {property?.title ?? "Property unavailable"}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {property?.town ?? "—"}
                          {property?.type ? ` · ${property.type}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                      {formatPrice(property?.price) && (
                        <span className="font-semibold text-zinc-300">
                          {formatPrice(property?.price)}
                        </span>
                      )}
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
                        <FileText className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-mono">{application.reference}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                        Submitted {formatDate(application.createdAt)}
                      </p>
                      {application.owner && (
                        <p className="flex items-center gap-1.5">
                          <UserRound className="h-3.5 w-3.5 shrink-0" />
                          {application.owner.fullName}
                          {application.owner.role === "AGENT"
                            ? " (Agent)"
                            : " (Landlord)"}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(application);
                          setConfirmWithdraw(false);
                          setWithdrawError("");
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-blue-500/50 hover:text-blue-300"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View details
                      </button>
                      {isAvailable && property?.slug && (
                        <Link
                          href={`/properties/${property.slug}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600/90 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
                        >
                          View property
                        </Link>
                      )}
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
            {applications.length === 0 ? (
              <>
                <ClipboardList className="mx-auto text-zinc-500" size={40} />
                <h2 className="mt-5 text-xl font-bold text-white">
                  No rental applications yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                  When you apply for a property, your applications and
                  their progress will appear here.
                </p>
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
                  No applications match your filters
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
          onClick={() => {
            setSelected(null);
            setConfirmWithdraw(false);
            setWithdrawError("");
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Application ${selected.reference}`}
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Application details
                </h2>
                <p className="mt-0.5 font-mono text-xs text-zinc-500">
                  {selected.reference}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setConfirmWithdraw(false);
                  setWithdrawError("");
                }}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
              <div className="flex items-center justify-between">
                <StatusPill status={selected.status} />
                <span className="text-xs text-zinc-500">
                  {statusLabel(selected.status)}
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
                  {formatPrice(selected.property?.price) && (
                    <span className="font-semibold text-zinc-300">
                      {formatPrice(selected.property?.price)}
                    </span>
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
                {selected.property?.status === "RENTED" && (
                  <p className="mt-2 text-xs font-semibold text-amber-300">
                    This property is no longer available.
                  </p>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Submitted</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDateTime(selected.createdAt)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Reviewed</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDateTime(selected.respondedAt)}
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
                {selected.property?.status && (
                  <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                    <dt className="text-xs text-zinc-500">Listing status</dt>
                    <dd className="mt-1">
                      <StatusPill status={selected.property.status} />
                    </dd>
                  </div>
                )}
              </dl>

              {selected.message && (
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Your message
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {selected.message}
                  </p>
                </div>
              )}

              {selected.responseNote && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-300">
                    Response from the property owner
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {selected.responseNote}
                  </p>
                  {selected.respondedAt && (
                    <p className="mt-2 text-xs text-zinc-500">
                      {formatDateTime(selected.respondedAt)}
                    </p>
                  )}
                </div>
              )}

              {selectedIsActive && (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3">
                  {!confirmWithdraw ? (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs leading-5 text-zinc-400">
                        Changed your mind? You can withdraw this application
                        while it is still pending.
                      </p>
                      <button
                        type="button"
                        onClick={() => setConfirmWithdraw(true)}
                        className="shrink-0 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/10"
                      >
                        Withdraw
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-semibold text-amber-200">
                        Withdraw this application?
                      </p>
                      <p className="mt-1 text-xs leading-5 text-zinc-400">
                        This cannot be undone. The property owner will be
                        notified of the withdrawal.
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          disabled={withdrawingId === selected.id}
                          onClick={() => void handleWithdraw(selected)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
                        >
                          {withdrawingId === selected.id
                            ? "Withdrawing..."
                            : "Yes, withdraw"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmWithdraw(false)}
                          className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600"
                        >
                          Keep application
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {withdrawError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {withdrawError}
                </p>
              )}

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
