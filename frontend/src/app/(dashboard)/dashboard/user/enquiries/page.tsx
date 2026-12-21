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
  Clock,
  Eye,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  ENQUIRY_STATUSES,
  listMyEnquiries,
  type EnquiryStatus,
  type MyEnquiry,
} from "@/lib/enquiries";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | EnquiryStatus;

const STATUS_FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All statuses" },
  ...ENQUIRY_STATUSES.map((s) => ({
    value: s as StatusFilter,
    label: s.replace(/_/g, " "),
  })),
];

function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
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

const PENDING_STATUSES: EnquiryStatus[] = ["NEW"];
const RESPONDED_STATUSES: EnquiryStatus[] = [
  "CONTACTED",
  "VIEWING_SCHEDULED",
];
const CLOSED_STATUSES: EnquiryStatus[] = ["RESOLVED", "CLOSED"];

export default function UserEnquiriesPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth();

  const [enquiries, setEnquiries] = useState<MyEnquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MyEnquiry | null>(null);

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || user.role !== "USER" || !accessToken) {
      setEnquiries([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      setEnquiries(await listMyEnquiries());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your enquiries. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, user, accessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const count = (statuses: EnquiryStatus[]) =>
      enquiries.filter((e) => statuses.includes(e.status)).length;
    return {
      total: enquiries.length,
      pending: count(PENDING_STATUSES),
      responded: count(RESPONDED_STATUSES),
      closed: count(CLOSED_STATUSES),
    };
  }, [enquiries]);

  // Search + status filter run locally over the loaded records.
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return enquiries.filter((enquiry) => {
      if (statusFilter !== "ALL" && enquiry.status !== statusFilter) {
        return false;
      }
      if (!term) return true;
      return [
        enquiry.property?.title,
        enquiry.property?.town,
        enquiry.property?.type,
        enquiry.recipient?.fullName,
        enquiry.message,
      ].some((field) => field?.toLowerCase().includes(term));
    });
  }, [enquiries, statusFilter, search]);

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
        title="My Enquiries"
        description="Track your property enquiries and stay updated on conversations with landlords and agents."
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
        title="My Enquiries"
        description="Track your property enquiries and stay updated on conversations with landlords and agents."
        role="USER"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
          <MessageSquare className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            House seeker account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Please sign in with a house seeker account to view your enquiries.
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
    { label: "Total Enquiries", value: stats.total, icon: MessageSquare },
    { label: "Pending Responses", value: stats.pending, icon: Clock },
    { label: "Responded", value: stats.responded, icon: Mail },
    { label: "Closed", value: stats.closed, icon: CheckCircle2 },
  ];

  return (
    <DashboardShell
      title="My Enquiries"
      description="Track your property enquiries and stay updated on conversations with landlords and agents."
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
                placeholder="Search by property, location or message..."
                aria-label="Search enquiries"
                className={`${inputClass} pl-10`}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                aria-label="Filter by status"
                className={`${inputClass} sm:w-52`}
              >
                {STATUS_FILTER_OPTIONS.map((option) => (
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
            Search and filters apply to your loaded enquiries.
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

        {/* List */}
        {isLoading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#0A0A0A] px-5 py-16 text-center">
            <MessageSquare className="mx-auto h-10 w-10 text-zinc-600" />
            <h3 className="mt-4 text-lg font-bold text-white">
              {hasActiveFilters ? "No matching enquiries" : "No enquiries yet."}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
              {hasActiveFilters
                ? "Try adjusting your search or status filter."
                : "When you contact a landlord or agent about a property, your enquiries will appear here."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 text-sm font-semibold text-blue-400 hover:text-blue-300"
              >
                Reset filters
              </button>
            ) : (
              <Link
                href="/properties"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Browse Properties
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((enquiry) => {
              const property = enquiry.property;
              const propertyAvailable = property?.status === "AVAILABLE";

              return (
                <article
                  key={enquiry.id}
                  className={`${cardClass} flex flex-col gap-4 p-5 transition hover:border-blue-500/30 sm:flex-row sm:items-center`}
                >
                  {/* Property image */}
                  <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-zinc-900 sm:w-36">
                    {property?.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={property.images[0]}
                        alt={property.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Building2 className="h-8 w-8 text-zinc-700" />
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-white">
                        {property?.title ?? "Property enquiry"}
                      </h3>
                      <StatusPill status={enquiry.status} />
                      {property && property.status === "RENTED" && (
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          No longer available
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                      {property && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {property.town}
                          {property.type ? ` · ${property.type}` : ""}
                        </span>
                      )}
                      {enquiry.recipient && (
                        <span className="inline-flex items-center gap-1">
                          <UserRound className="h-3 w-3" />
                          {enquiry.recipient.fullName} (
                          {enquiry.recipient.role === "AGENT"
                            ? "Agent"
                            : "Landlord"}
                          )
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {formatDateTime(enquiry.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-400">
                      {enquiry.message}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelected(enquiry)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-blue-500/50 hover:text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                    {property?.slug && propertyAvailable && (
                      <Link
                        href={`/properties/${property.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600/10 px-3.5 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-600 hover:text-white"
                      >
                        Property
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail dialog */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enquiry-detail-title"
          onClick={() => setSelected(null)}
        >
          <div
            className={`${cardClass} max-h-[85vh] w-full max-w-lg overflow-y-auto p-6`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="enquiry-detail-title"
                  className="text-lg font-bold text-white"
                >
                  {selected.property?.title ?? "Property enquiry"}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <StatusPill status={selected.status} />
                  {selected.property && (
                    <span className="text-xs text-zinc-500">
                      {selected.property.town}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
                className="rounded-lg border border-zinc-700 p-2 text-zinc-400 transition hover:border-zinc-600 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                <dt className="text-zinc-500">Sent to</dt>
                <dd className="text-right font-medium text-white">
                  {selected.recipient
                    ? `${selected.recipient.fullName} (${
                        selected.recipient.role === "AGENT"
                          ? "Agent"
                          : "Landlord"
                      })`
                    : "—"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                <dt className="text-zinc-500">Submitted</dt>
                <dd className="text-right font-medium text-white">
                  {formatDateTime(selected.createdAt)}
                </dd>
              </div>
              {selected.property?.price && (
                <div className="flex items-start justify-between gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                  <dt className="text-zinc-500">Yearly rent</dt>
                  <dd className="text-right font-medium text-white">
                    {formatPrice(selected.property.price)}
                  </dd>
                </div>
              )}
              <div className="flex gap-4 rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3 text-xs text-zinc-400">
                {selected.property?.bedrooms !== undefined && (
                  <span className="inline-flex items-center gap-1">
                    <BedDouble className="h-3.5 w-3.5" />
                    {selected.property.bedrooms} beds
                  </span>
                )}
                {selected.property?.bathrooms !== undefined && (
                  <span className="inline-flex items-center gap-1">
                    <Bath className="h-3.5 w-3.5" />
                    {selected.property.bathrooms} baths
                  </span>
                )}
              </div>
            </dl>

            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Your message
              </p>
              <div className="rounded-xl border border-zinc-800/60 bg-black/40 px-4 py-3">
                <p className="whitespace-pre-wrap text-sm leading-7 text-zinc-300">
                  {selected.message}
                </p>
              </div>
              <p className="mt-3 text-xs text-zinc-600">
                Contact details you provided:{" "}
                {selected.email} · {selected.phone}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {selected.property?.slug &&
                selected.property.status === "AVAILABLE" && (
                  <Link
                    href={`/properties/${selected.property.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                  >
                    View Property
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              {selected.property?.status === "RENTED" && (
                <span className="inline-flex items-center rounded-xl border border-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-500">
                  Property no longer available
                </span>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
