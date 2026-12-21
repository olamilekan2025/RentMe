"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  MapPin,
  RefreshCw,
  Search,
  Star,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { ApiError } from "@/lib/api";
import {
  listModerationReviews,
  moderatePropertyReview,
  type PropertyReview,
  type PropertyReviewStatus,
} from "@/lib/property-reviews";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | PropertyReviewStatus;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All reviews" },
  { value: "PENDING", label: "Pending" },
  { value: "PUBLISHED", label: "Published" },
  { value: "REJECTED", label: "Rejected" },
  { value: "HIDDEN", label: "Hidden" },
];

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={14}
          className={
            value <= rating
              ? "fill-amber-400 text-amber-400"
              : "text-zinc-600"
          }
        />
      ))}
    </div>
  );
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<PropertyReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PropertyReview | null>(null);
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setReviews(await listModerationReviews());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load reviews. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const rated = reviews.filter((r) => r.rating > 0);
    return {
      total: reviews.length,
      pending: reviews.filter((r) => r.status === "PENDING").length,
      published: reviews.filter((r) => r.status === "PUBLISHED").length,
      rejected: reviews.filter(
        (r) => r.status === "REJECTED" || r.status === "HIDDEN"
      ).length,
      average:
        rated.length > 0
          ? rated.reduce((sum, r) => sum + r.rating, 0) / rated.length
          : 0,
    };
  }, [reviews]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reviews.filter((review) => {
      if (statusFilter !== "ALL" && review.status !== statusFilter) {
        return false;
      }
      if (!term) return true;
      return [
        review.property?.title,
        review.property?.town,
        review.reviewerName,
        review.title,
        review.comment,
        review.owner?.fullName,
      ].some((field) => field?.toLowerCase().includes(term));
    });
  }, [reviews, statusFilter, search]);

  const hasActiveFilters = statusFilter !== "ALL" || search !== "";

  function applySearch() {
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("ALL");
  }

  async function handleModerate(
    review: PropertyReview,
    status: PropertyReviewStatus
  ) {
    setModeratingId(review.id);
    setError("");
    setNotice("");
    try {
      const updated = await moderatePropertyReview(review.id, status);
      setReviews((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setSelected((prev) =>
        prev && prev.id === updated.id ? updated : prev
      );
      setNotice(`Review marked as ${status.toLowerCase()}.`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update this review. Please try again."
      );
    } finally {
      setModeratingId(null);
    }
  }

  const summaryCards = [
    { label: "Total Reviews", value: stats.total, icon: Star },
    { label: "Pending", value: stats.pending, icon: RefreshCw },
    { label: "Published", value: stats.published, icon: CheckCircle2 },
    { label: "Rejected / Hidden", value: stats.rejected, icon: XCircle },
    {
      label: "Average Rating",
      value: stats.average > 0 ? stats.average.toFixed(1) : "—",
      icon: Star,
    },
  ];

  return (
    <DashboardShell
      title="Reviews & Ratings"
      description="Moderate tenant property reviews before they appear publicly."
      role="SUPER_ADMIN"
    >
      <div className="space-y-6">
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
        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3">
            <p className="text-sm text-emerald-300">{notice}</p>
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss"
              className="text-emerald-300/70 transition hover:text-emerald-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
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
                placeholder="Search by property, reviewer, comment..."
                aria-label="Search reviews"
                className={`${inputClass} pl-10`}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                aria-label="Filter reviews"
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
            Filters apply to your loaded reviews.
          </p>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
              />
            ))}
          </div>
        )}

        {/* List */}
        {!isLoading && filtered.length > 0 && (
          <div className="space-y-4">
            {filtered.map((review) => (
              <article
                key={review.id}
                className={`${cardClass} p-5 transition hover:border-zinc-700/60`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    {review.property?.images?.[0] ? (
                      <img
                        src={review.property.images[0]}
                        alt={review.property.title ?? "Property"}
                        className="h-16 w-20 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-zinc-900">
                        <Building2 className="h-6 w-6 text-zinc-700" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill status={review.status} />
                        <StarRow rating={review.rating} />
                      </div>
                      <h3 className="mt-2 truncate text-base font-bold text-white">
                        {review.property?.title ?? "Property unavailable"}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
                        <MapPin className="h-3.5 w-3.5" />
                        {review.property?.town ?? "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelected(review)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-blue-500/50 hover:text-blue-300"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Review
                    </button>
                    {review.status !== "PUBLISHED" && (
                      <button
                        type="button"
                        disabled={moderatingId === review.id}
                        onClick={() =>
                          void handleModerate(review, "PUBLISHED")
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/90 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Publish
                      </button>
                    )}
                    {review.status === "PUBLISHED" && (
                      <button
                        type="button"
                        disabled={moderatingId === review.id}
                        onClick={() =>
                          void handleModerate(review, "HIDDEN")
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/10 disabled:opacity-60"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide
                      </button>
                    )}
                    {review.status !== "REJECTED" && (
                      <button
                        type="button"
                        disabled={moderatingId === review.id}
                        onClick={() =>
                          void handleModerate(review, "REJECTED")
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/10 disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Reviewer
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-300">
                      <UserRound className="h-3.5 w-3.5" />
                      {review.reviewerName ?? "RentMe Osun user"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Property owner
                    </p>
                    <p className="mt-1 text-sm text-zinc-300">
                      {review.owner?.fullName ?? "—"}
                      {review.owner?.role ? ` (${review.owner.role})` : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Submitted
                    </p>
                    <p className="mt-1 text-sm text-zinc-300">
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Rental ref
                    </p>
                    <p className="mt-1 font-mono text-xs text-zinc-400">
                      {review.rental || "—"}
                    </p>
                  </div>
                </div>

                {(review.title || review.comment) && (
                  <div className="mt-4 rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                    {review.title && (
                      <p className="text-sm font-semibold text-zinc-200">
                        {review.title}
                      </p>
                    )}
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-400">
                      {review.comment}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {/* Empty */}
        {!isLoading && !error && filtered.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
            <Star className="mx-auto text-zinc-500" size={40} />
            <h2 className="mt-5 text-xl font-bold text-white">
              {reviews.length === 0
                ? "No reviews yet"
                : "No reviews match your filters"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
              {reviews.length === 0
                ? "Tenant reviews will appear here for moderation once submitted."
                : "Try adjusting your search or status filter."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-600 hover:text-white"
              >
                Reset filters
              </button>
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
            aria-label="Review details"
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Review details
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  ID {selected.id}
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
                <StarRow rating={selected.rating} />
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
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Reviewer</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {selected.reviewerName ?? "RentMe Osun user"}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Submitted</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDate(selected.createdAt)}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Property owner</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {selected.owner?.fullName ?? "—"}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Rental</dt>
                  <dd className="mt-1 break-all font-mono text-xs font-semibold text-white">
                    {selected.rental || "—"}
                  </dd>
                </div>
              </dl>

              {selected.title && (
                <p className="text-sm font-semibold text-zinc-200">
                  {selected.title}
                </p>
              )}
              <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                  {selected.comment}
                </p>
              </div>

              {selected.ownerResponse?.text && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-300">
                    Owner response
                    {selected.owner?.fullName
                      ? ` — ${selected.owner.fullName}`
                      : ""}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {selected.ownerResponse.text}
                  </p>
                  {selected.ownerResponse.respondedAt && (
                    <p className="mt-2 text-xs text-zinc-500">
                      {formatDate(selected.ownerResponse.respondedAt)}
                    </p>
                  )}
                </div>
              )}

              {/* Moderation actions */}
              <div className="rounded-xl border border-white/[0.06] bg-black/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Moderation
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(["PUBLISHED", "HIDDEN", "REJECTED"] as const).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={
                          moderatingId === selected.id ||
                          selected.status === status
                        }
                        onClick={() =>
                          void handleModerate(selected, status)
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
                          status === "PUBLISHED"
                            ? "bg-emerald-600/90 text-white hover:bg-emerald-500"
                            : status === "HIDDEN"
                              ? "border border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                              : "border border-red-500/40 text-red-300 hover:bg-red-500/10"
                        }`}
                      >
                        {status === "PUBLISHED"
                          ? "Publish"
                          : status === "HIDDEN"
                            ? "Hide"
                            : "Reject"}
                      </button>
                    )
                  )}
                  {moderatingId === selected.id && (
                    <span className="self-center text-xs text-zinc-500">
                      Updating...
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[11px] leading-4 text-zinc-600">
                  Only published reviews are visible on the public property
                  page.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
