"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  Eye,
  Filter,
  Home,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import {
  listMyListings,
  updatePropertyAvailability,
  type MyListingsResult,
  type MyProperty,
} from "@/lib/properties";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

const PROPERTY_TYPES = [
  "Self Contain",
  "Mini Flat",
  "Flat",
  "Duplex",
  "Detached House",
] as const;

const verificationColors: Record<string, string> = {
  VERIFIED: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  PENDING: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  UNDER_REVIEW: "text-blue-300 border-blue-500/30 bg-blue-500/10",
  REJECTED: "text-red-300 border-red-500/30 bg-red-500/10",
  SUSPENDED: "text-red-300 border-red-500/30 bg-red-500/10",
  NOT_SUBMITTED: "text-zinc-400 border-zinc-600/30 bg-zinc-600/10",
};

function formatPrice(price: number) {
  return `₦${price.toLocaleString()}`;
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AgentListingsPage() {
  const [result, setResult] = useState<MyListingsResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [townFilter, setTownFilter] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);

  const [availabilityTarget, setAvailabilityTarget] = useState<MyProperty | null>(null);
  const [availabilityNote, setAvailabilityNote] = useState("");
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await listMyListings({
        page,
        search: search || undefined,
        type: typeFilter || undefined,
        status: statusFilter || undefined,
        town: townFilter || undefined,
        sort,
      });
      setResult(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your listings. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, search, typeFilter, statusFilter, townFilter, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  const properties = result?.properties ?? [];
  const stats = result?.stats ?? { total: 0, available: 0, rented: 0 };
  const pagination = result?.pagination ?? null;

  const hasActiveFilters =
    search !== "" || typeFilter !== "" || statusFilter !== "" || townFilter !== "";

  function applyFilters() {
    setPage(1);
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setTypeFilter("");
    setStatusFilter("");
    setTownFilter("");
    setSort("newest");
    setPage(1);
  }

  async function confirmAvailability() {
    if (!availabilityTarget || isUpdatingAvailability) return;
    const nextStatus =
      availabilityTarget.status === "AVAILABLE" ? "RENTED" : "AVAILABLE";

    setIsUpdatingAvailability(true);
    setActionError("");
    try {
      await updatePropertyAvailability(
        availabilityTarget.id,
        nextStatus,
        availabilityNote.trim() || undefined
      );
      setAvailabilityTarget(null);
      setAvailabilityNote("");
      await load();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Unable to update availability. Please try again."
      );
    } finally {
      setIsUpdatingAvailability(false);
    }
  }

  const summaryCards = [
    { label: "Total Listings", value: stats.total, icon: Building2 },
    { label: "Available", value: stats.available, icon: Home },
    { label: "Rented", value: stats.rented, icon: CheckCircle2 },
  ];

  return (
    <DashboardShell
      title="My Listings"
      description="Manage your property listings, update property information and monitor availability."
      role="AGENT"
    >
      <div className="space-y-6">
        {/* Header actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-400">
            {stats.total} listing{stats.total === 1 ? "" : "s"} under your
            agency
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <Link
              href="/dashboard/agent/properties/new"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Add New Property
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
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
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyFilters();
                }}
                placeholder="Search title..."
                aria-label="Search listings"
                className={`${inputClass} pl-10`}
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by property type"
              className={inputClass}
            >
              <option value="">All types</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by availability"
              className={inputClass}
            >
              <option value="">All statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="RENTED">Rented</option>
            </select>
            <input
              type="text"
              value={townFilter}
              onChange={(e) => {
                setTownFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by town..."
              aria-label="Filter by town"
              maxLength={100}
              className={inputClass}
            />
            <div className="flex gap-2">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as "newest" | "oldest");
                  setPage(1);
                }}
                aria-label="Sort listings"
                className={`${inputClass} flex-1`}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
              <button
                type="button"
                onClick={applyFilters}
                className="rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Go
              </button>
            </div>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 transition hover:text-blue-300"
            >
              <X className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>

        {actionError && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {actionError}
          </p>
        )}

        {/* Listings */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-10 text-center">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 text-sm font-semibold text-red-200 underline"
            >
              Retry
            </button>
          </div>
        ) : properties.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-[#0A0A0A] px-5 py-16 text-center">
            <Building2 className="mx-auto h-10 w-10 text-zinc-600" />
            <h3 className="mt-4 text-lg font-bold text-white">
              {hasActiveFilters
                ? "No listings match your filters"
                : "No property listings yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
              {hasActiveFilters
                ? "Try adjusting your search or filters."
                : "Create your first property listing to start reaching house seekers across Osun State."}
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
                href="/dashboard/agent/properties/new"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                <Plus className="h-4 w-4" />
                Add Your First Property
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {properties.map((property) => (
              <article
                key={property.id}
                className={`${cardClass} flex flex-col overflow-hidden transition hover:border-blue-500/30`}
              >
                {/* Image */}
                <div className="relative aspect-[16/9] bg-zinc-900">
                  {property.images && property.images.length > 0 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={property.images[0]}
                      alt={property.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Building2 className="h-10 w-10 text-zinc-700" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-2">
                    <StatusPill status={property.status} />
                  </div>
                  <span
                    className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${verificationColors[property.verificationStatus] ?? verificationColors.NOT_SUBMITTED}`}
                  >
                    {property.verificationStatus.replace(/_/g, " ")}
                  </span>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-sm font-bold text-white">
                    {property.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                    <MapPin className="h-3 w-3" />
                    {property.town}
                    {property.address ? ` · ${property.address}` : ""}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                    {property.type && <span>{property.type}</span>}
                    {property.bedrooms !== undefined && (
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3.5 w-3.5" />
                        {property.bedrooms}
                      </span>
                    )}
                    {property.bathrooms !== undefined && (
                      <span className="inline-flex items-center gap-1">
                        <Bath className="h-3.5 w-3.5" />
                        {property.bathrooms}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-zinc-500">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(property.createdAt)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-end justify-between border-t border-white/[0.06] pt-4">
                    <div>
                      <p className="text-lg font-bold text-blue-400">
                        {formatPrice(property.price)}
                        <span className="text-xs font-medium text-zinc-500">
                          /year
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/properties/${property.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-blue-500/50 hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setAvailabilityTarget(property);
                          setAvailabilityNote("");
                          setActionError("");
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          property.status === "AVAILABLE"
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        }`}
                      >
                        {property.status === "AVAILABLE"
                          ? "Mark Rented"
                          : "Mark Available"}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-zinc-500">
              Page {pagination.page} of {pagination.pages} · {pagination.total}{" "}
              listings
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages || isLoading}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Availability dialog */}
        {availabilityTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="availability-title"
            onClick={() => !isUpdatingAvailability && setAvailabilityTarget(null)}
          >
            <div
              className={`${cardClass} w-full max-w-md p-6`}
              onClick={(e) => e.stopPropagation()}
            >
              <h3
                id="availability-title"
                className="text-lg font-bold text-white"
              >
                {availabilityTarget.status === "AVAILABLE"
                  ? "Mark as Rented?"
                  : "Mark as Available?"}
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {availabilityTarget.status === "AVAILABLE"
                  ? `"${availabilityTarget.title}" will be marked as rented and removed from available searches.`
                  : `"${availabilityTarget.title}" will be marked as available again.`}
              </p>
              <div className="mt-4">
                <label
                  htmlFor="availability-note"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Note{" "}
                  <span className="text-zinc-600">(optional, recorded in history)</span>
                </label>
                <input
                  id="availability-note"
                  type="text"
                  maxLength={500}
                  value={availabilityNote}
                  onChange={(e) => setAvailabilityNote(e.target.value)}
                  placeholder="e.g. Tenant moved in on 1st November"
                  className={inputClass}
                />
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAvailabilityTarget(null)}
                  disabled={isUpdatingAvailability}
                  className="rounded-xl border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 transition hover:text-white disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmAvailability()}
                  disabled={isUpdatingAvailability}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
                >
                  {isUpdatingAvailability ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
