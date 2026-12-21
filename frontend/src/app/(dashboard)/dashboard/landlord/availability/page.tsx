"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  ArrowUpNarrowWide,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  ExternalLink,
  FileSearch,
  History,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import {
  listMyProperties,
  updatePropertyAvailability,
  type MyProperty,
} from "@/lib/properties";
import { ApiError } from "@/lib/api";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const selectClass = `${inputClass} appearance-none pr-8`;

type StatusFilter = "ALL" | "AVAILABLE" | "RENTED";
type SortMode = "newest" | "oldest" | "price_asc" | "price_desc";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "AVAILABLE", label: "Available" },
  { value: "RENTED", label: "Rented" },
];

const SORT_OPTIONS: { value: SortMode; label: string; icon: React.ElementType }[] = [
  { value: "newest", label: "Newest", icon: ArrowDownWideNarrow },
  { value: "oldest", label: "Oldest", icon: ArrowUpNarrowWide },
  { value: "price_asc", label: "Price: low to high", icon: ArrowUpDown },
  { value: "price_desc", label: "Price: high to low", icon: ArrowUpDown },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const AVAILABILITY_OPTIONS = [
  { value: "AVAILABLE", label: "Available", description: "Open for new tenants" },
  { value: "RENTED", label: "Rented", description: "Occupied — no longer available" },
] as const;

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

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-xl bg-white/[0.04] ${className}`} />
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  accent: string;
}) {
  return (
    <div className={`${cardClass} p-4`}>
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}
      >
        <Icon size={17} />
      </div>
      <p className="mt-3 text-xl font-bold text-white">{value}</p>
      <p className="mt-0.5 text-[11px] font-medium text-zinc-500">{label}</p>
    </div>
  );
}

export default function LandlordAvailabilityPage() {
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [detailsProperty, setDetailsProperty] = useState<MyProperty | null>(null);
  const [updateTarget, setUpdateTarget] = useState<MyProperty | null>(null);
  const [newStatus, setNewStatus] = useState<"AVAILABLE" | "RENTED">(
    "AVAILABLE"
  );
  const [updateNote, setUpdateNote] = useState("");
  const [confirmStep, setConfirmStep] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      setProperties(await listMyProperties());
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load your properties."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const propertyTypes = useMemo(() => {
    const types = new Set(
      properties.map((property) => property.type).filter(Boolean)
    );
    return Array.from(types).sort() as string[];
  }, [properties]);

  const stats = useMemo(
    () => ({
      total: properties.length,
      available: properties.filter((p) => p.status === "AVAILABLE").length,
      rented: properties.filter((p) => p.status === "RENTED").length,
      pendingVerification: properties.filter((p) =>
        ["NOT_SUBMITTED", "PENDING", "UNDER_REVIEW"].includes(
          p.verificationStatus
        )
      ).length,
    }),
    [properties]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = properties.filter((property) => {
      if (statusFilter !== "ALL" && property.status !== statusFilter)
        return false;
      if (typeFilter !== "ALL" && property.type !== typeFilter) return false;

      if (query) {
        const haystack = [
          property.title,
          property.town,
          property.address ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      switch (sortMode) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "price_asc":
          return a.price - b.price;
        case "price_desc":
          return b.price - a.price;
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });

    return result;
  }, [properties, search, statusFilter, typeFilter, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, typeFilter, sortMode, pageSize]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    typeFilter !== "ALL" ||
    sortMode !== "newest";

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setTypeFilter("ALL");
    setSortMode("newest");
  }

  function openUpdateModal(property: MyProperty) {
    setUpdateTarget(property);
    setNewStatus(
      property.status === "AVAILABLE" ? "RENTED" : "AVAILABLE"
    );
    setUpdateNote("");
    setConfirmStep(false);
    setModalError("");
  }

  function closeUpdateModal() {
    if (isSaving) return;
    setUpdateTarget(null);
    setConfirmStep(false);
    setModalError("");
  }

  function applyUpdatedProperty(updated: MyProperty) {
    setProperties((current) =>
      current.map((property) =>
        property.id === updated.id ? updated : property
      )
    );
    setDetailsProperty((current) =>
      current?.id === updated.id ? updated : current
    );
  }

  async function handleSaveAvailability() {
    if (!updateTarget) return;

    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }

    setIsSaving(true);
    setModalError("");

    try {
      const updated = await updatePropertyAvailability(
        updateTarget.id,
        newStatus,
        updateNote
      );
      applyUpdatedProperty(updated);
      setNotice(
        `"${updateTarget.title}" is now marked as ${newStatus.toLowerCase()}.`
      );
      setUpdateTarget(null);
      setConfirmStep(false);
    } catch (error) {
      setModalError(
        error instanceof ApiError
          ? error.message
          : "Unable to update availability."
      );
    } finally {
      setIsSaving(false);
    }
  }

  function pageNumbers(): (number | "ellipsis")[] {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    if (start > 2) pages.push("ellipsis");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }

  return (
    <DashboardShell
      title="Property Availability"
      description="Manage the availability of your property listings and keep prospective tenants informed."
      role="LANDLORD"
    >
      <div className="space-y-6">
        {errorMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => void load()}
              className="shrink-0 text-xs font-semibold text-red-200 underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}
        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-emerald-300/70 transition hover:text-emerald-200"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary cards */}
        {isLoading ? (
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[92px]" />
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Total Properties"
              value={stats.total}
              icon={Building2}
              accent="bg-blue-500/10 text-blue-400"
            />
            <StatCard
              label="Available"
              value={stats.available}
              icon={CheckCircle2}
              accent="bg-emerald-500/10 text-emerald-400"
            />
            <StatCard
              label="Rented"
              value={stats.rented}
              icon={CircleDollarSign}
              accent="bg-blue-500/10 text-blue-400"
            />
            <StatCard
              label="Pending Verification"
              value={stats.pendingVerification}
              icon={ClipboardList}
              accent="bg-amber-500/10 text-amber-400"
            />
          </section>
        )}

        {/* Filters */}
        <section className={`${cardClass} p-4 sm:p-5`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            <div className="relative sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title or location..."
                className={`${inputClass} pl-9`}
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className={selectClass}
                aria-label="Filter by availability status"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className={selectClass}
                aria-label="Filter by property type"
              >
                <option value="ALL">All types</option>
                {propertyTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <select
                value={sortMode}
                onChange={(event) =>
                  setSortMode(event.target.value as SortMode)
                }
                className={selectClass}
                aria-label="Sort properties"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <select
                  value={pageSize}
                  onChange={(event) =>
                    setPageSize(Number(event.target.value))
                  }
                  className={selectClass}
                  aria-label="Rows per page"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size} / page
                    </option>
                  ))}
                </select>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/10 px-3 text-xs font-medium text-zinc-400 transition hover:border-white/20 hover:text-white"
                >
                  <SlidersHorizontal size={13} />
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Table */}
        <section className={`${cardClass} overflow-hidden`}>
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-16" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
                <FileSearch size={26} className="text-zinc-600" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                {properties.length === 0
                  ? "No properties yet"
                  : "No properties match your filters"}
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
                {properties.length === 0
                  ? "Create your first listing to start managing availability."
                  : "Try adjusting your search or filters."}
              </p>
              {properties.length === 0 ? (
                <Link
                  href="/dashboard/landlord/properties/new"
                  className="mt-5 h-10 rounded-xl bg-[#2563EB] px-5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  Add New Property
                </Link>
              ) : (
                hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 h-10 rounded-xl bg-[#2563EB] px-5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                  >
                    Clear filters
                  </button>
                )
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="px-5 py-3">Property</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Rent / yr</th>
                      <th className="px-4 py-3">Availability</th>
                      <th className="px-4 py-3">Last updated</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginated.map((property) => (
                      <tr
                        key={property.id}
                        className="transition hover:bg-white/[0.02]"
                      >
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => setDetailsProperty(property)}
                            className="flex items-center gap-3 text-left"
                          >
                            <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-[#0F0F10]">
                              {property.images?.[0] ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={property.images[0]}
                                  alt={property.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <Building2
                                    size={16}
                                    className="text-zinc-700"
                                  />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[220px] truncate font-medium text-white">
                                {property.title}
                              </p>
                              <p className="text-[11px] text-zinc-500">
                                {property.bedrooms ?? "—"} bed ·{" "}
                                {property.bathrooms ?? "—"} bath
                              </p>
                            </div>
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="flex items-center gap-1 text-zinc-400">
                            <MapPin size={11} className="text-zinc-600" />
                            {property.town}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-400">
                          {property.type ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-white">
                          {formatPrice(property.price)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1">
                            <StatusPill status={property.status} />
                            <StatusPill status={property.verificationStatus} />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-zinc-400">
                          {formatDate(property.updatedAt ?? property.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/properties/${property.slug}`}
                              target="_blank"
                              className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 transition hover:border-white/20 hover:text-white"
                            >
                              <ExternalLink size={11} />
                              View
                            </Link>
                            <button
                              type="button"
                              onClick={() => openUpdateModal(property)}
                              className="flex items-center gap-1 rounded-lg border border-[#3B82F6]/40 bg-[#2563EB]/10 px-2.5 py-1.5 text-[11px] font-semibold text-blue-300 transition hover:bg-[#2563EB]/20"
                            >
                              <CalendarClock size={11} />
                              Update
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 px-5 py-4">
                <p className="text-xs text-zinc-500">
                  Showing {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filtered.length)} of{" "}
                  {filtered.length} properties
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {pageNumbers().map((item, index) =>
                    item === "ellipsis" ? (
                      <span key={`e-${index}`} className="px-1 text-xs text-zinc-600">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setPage(item)}
                        className={`h-8 w-8 rounded-lg text-xs font-semibold transition ${
                          item === safePage
                            ? "bg-[#2563EB] text-white"
                            : "border border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Details drawer */}
      {detailsProperty && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close property details"
            onClick={() => setDetailsProperty(null)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-white/10 bg-[#080808] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-white">
                  {detailsProperty.title}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
                  <MapPin size={11} />
                  {detailsProperty.town}
                  {detailsProperty.address ? `, ${detailsProperty.address}` : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusPill status={detailsProperty.status} />
                  <StatusPill status={detailsProperty.verificationStatus} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailsProperty(null)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Gallery */}
              {detailsProperty.images && detailsProperty.images.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {detailsProperty.images.slice(0, 4).map((image, index) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={index}
                      src={image}
                      alt={`${detailsProperty.title} ${index + 1}`}
                      className="h-28 w-full rounded-xl object-cover"
                    />
                  ))}
                </div>
              ) : (
                <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-white/10">
                  <Building2 size={30} className="text-zinc-700" />
                </div>
              )}

              {/* Facts */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-2xl border border-white/5 bg-[#0F0F10] p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Rent
                  </p>
                  <p className="mt-1 text-sm font-bold text-white">
                    {formatPrice(detailsProperty.price)}
                    <span className="text-[11px] font-medium text-zinc-500">
                      /yr
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Type
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {detailsProperty.type ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Beds / Baths
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {detailsProperty.bedrooms ?? "—"} /{" "}
                    {detailsProperty.bathrooms ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Listed
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    {formatDate(detailsProperty.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Last updated
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    {formatDate(
                      detailsProperty.updatedAt ?? detailsProperty.createdAt
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Verified
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    {detailsProperty.verifiedAt
                      ? formatDate(detailsProperty.verifiedAt)
                      : "Not yet"}
                  </p>
                </div>
              </div>

              {detailsProperty.description && (
                <p className="text-sm leading-6 text-zinc-400">
                  {detailsProperty.description}
                </p>
              )}

              {/* Availability history */}
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <History size={15} className="text-[#60A5FA]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    Availability history
                  </h3>
                </div>
                {detailsProperty.availabilityHistory &&
                detailsProperty.availabilityHistory.length > 0 ? (
                  <ol className="relative space-y-4 border-l border-white/10 pl-5">
                    {[...detailsProperty.availabilityHistory]
                      .reverse()
                      .map((entry, index) => (
                        <li key={index} className="relative">
                          <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#080808] bg-[#3B82F6]" />
                          <p className="text-sm font-medium text-white">
                            {entry.previousStatus} → {entry.newStatus}
                          </p>
                          {entry.note && (
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {entry.note}
                            </p>
                          )}
                          <p className="mt-0.5 text-[11px] text-zinc-600">
                            {formatDateTime(entry.changedAt)}
                          </p>
                        </li>
                      ))}
                  </ol>
                ) : (
                  <p className="text-xs text-zinc-600">
                    No availability changes recorded yet.
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-3 border-t border-white/10 p-5">
              <Link
                href={`/properties/${detailsProperty.slug}`}
                target="_blank"
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:border-white/20 hover:text-white"
              >
                <ExternalLink size={15} />
                Public page
              </Link>
              <button
                type="button"
                onClick={() => {
                  const property = detailsProperty;
                  setDetailsProperty(null);
                  openUpdateModal(property);
                }}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                <CalendarClock size={15} />
                Update availability
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Update availability modal */}
      {updateTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A0A0A] p-6 shadow-2xl">
            {!confirmStep ? (
              <>
                <h3 className="text-lg font-bold text-white">
                  Update availability
                </h3>
                <p className="mt-1 text-sm text-zinc-500">
                  Choose the new availability status for this listing.
                </p>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/5 bg-black/30 p-3">
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#0F0F10]">
                    {updateTarget.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={updateTarget.images[0]}
                        alt={updateTarget.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Building2 size={16} className="text-zinc-700" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {updateTarget.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {updateTarget.town} · {formatPrice(updateTarget.price)}/yr
                    </p>
                    <div className="mt-1.5">
                      <StatusPill status={updateTarget.status} />
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-xs font-medium text-zinc-400">
                    New status
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {AVAILABILITY_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setNewStatus(option.value)}
                        className={`rounded-xl border p-3 text-left transition ${
                          newStatus === option.value
                            ? "border-[#3B82F6] bg-[#2563EB]/15"
                            : "border-white/10 hover:border-white/20"
                        }`}
                      >
                        <p
                          className={`text-sm font-semibold ${
                            newStatus === option.value
                              ? "text-blue-300"
                              : "text-white"
                          }`}
                        >
                          {option.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {option.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="availabilityNote"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    Note (optional)
                  </label>
                  <textarea
                    id="availabilityNote"
                    value={updateNote}
                    onChange={(event) => setUpdateNote(event.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="e.g. Tenant moved out, ready for new renters"
                    className="h-auto w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                  />
                </div>

                {modalError && (
                  <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {modalError}
                  </p>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={closeUpdateModal}
                    className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveAvailability()}
                    disabled={newStatus === updateTarget.status || isSaving}
                    className="h-11 flex-1 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving ? "Saving..." : "Continue"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10">
                  <CalendarClock size={22} className="text-amber-400" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-white">
                  Confirm availability change
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                  Mark <span className="font-semibold text-white">{updateTarget.title}</span>{" "}
                  as{" "}
                  <span className="font-semibold text-white">
                    {newStatus.toLowerCase()}
                  </span>
                  ? This updates what prospective tenants see on the public
                  listing.
                </p>
                {updateNote.trim() && (
                  <p className="mt-3 rounded-lg border border-white/5 bg-black/30 px-3 py-2 text-xs text-zinc-400">
                    Note: {updateNote.trim()}
                  </p>
                )}

                {modalError && (
                  <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {modalError}
                  </p>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmStep(false)}
                    disabled={isSaving}
                    className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveAvailability()}
                    disabled={isSaving}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    {isSaving && <Loader2 size={15} className="animate-spin" />}
                    {isSaving ? "Saving..." : "Confirm update"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
