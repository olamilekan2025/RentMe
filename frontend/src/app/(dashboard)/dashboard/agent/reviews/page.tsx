"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
  History,
  Loader2,
  MailWarning,
  MapPin,
  MessageSquareReply,
  Pencil,
  Search,
  Send,
  ShieldAlert,
  Star,
  ThumbsDown,
  ThumbsUp,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import {
  getReview,
  listReviews,
  reportReview,
  respondToReview,
  REVIEW_REPORT_REASONS,
  REVIEW_STATUSES,
  type Review,
  type ReviewReportReason,
  type ReviewStatus,
} from "@/lib/reviews";
import { listMyProperties, type MyProperty } from "@/lib/properties";
import { ApiError } from "@/lib/api";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-3 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

const labelClass = "mb-1.5 block text-xs font-medium text-zinc-300";
const selectClass = `${inputClass} appearance-none pr-8`;

const STATUS_META: Record<ReviewStatus, { label: string; chip: string }> = {
  PENDING: {
    label: "Pending review",
    chip: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  PUBLISHED: {
    label: "Published",
    chip: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  FLAGGED: {
    label: "Flagged",
    chip: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  },
  HIDDEN: {
    label: "Hidden",
    chip: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
  },
  REJECTED: {
    label: "Rejected",
    chip: "border-red-500/30 bg-red-500/10 text-red-300",
  },
};

const REPORT_REASON_LABELS: Record<ReviewReportReason, string> =
  Object.fromEntries(
    REVIEW_REPORT_REASONS.map((r) => [r.value, r.label])
  ) as Record<ReviewReportReason, string>;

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
  return `${formatDate(value)} · ${new Date(value).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

function monthKey(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
  });
}

function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "R"
  );
}

function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={
            star <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-transparent text-zinc-700"
          }
        />
      ))}
    </span>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-xl bg-white/[0.04] ${className}`} />
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm text-zinc-200">{value}</p>
    </div>
  );
}

export default function AgentReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [todayLabel, setTodayLabel] = useState("");

  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState<"ALL" | number>("ALL");
  const [responseFilter, setResponseFilter] = useState<
    "ALL" | "RESPONDED" | "UNANSWERED"
  >("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ReviewStatus>(
    "ALL"
  );
  const [propertyFilter, setPropertyFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortMode, setSortMode] = useState<
    "newest" | "oldest" | "rating_high" | "rating_low"
  >("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<Review | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailBusy, setDetailBusy] = useState(false);

  const [responseOpen, setResponseOpen] = useState(false);
  const [responseDraft, setResponseDraft] = useState("");
  const [responseError, setResponseError] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({
    reason: "" as ReviewReportReason | "",
    description: "",
  });
  const [reportError, setReportError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const [reviewList, propertyList] = await Promise.all([
        listReviews(),
        listMyProperties().catch(() => []),
      ]);

      setReviews(reviewList);
      setProperties(propertyList);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to load reviews."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  // Stats
  const stats = useMemo(() => {
    const total = reviews.length;
    const avg =
      total > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / total
        : 0;
    const fiveStar = reviews.filter((r) => r.rating === 5).length;
    const fourStar = reviews.filter((r) => r.rating === 4).length;
    const unanswered = reviews.filter((r) => !r.response).length;

    return { total, avg, fiveStar, fourStar, unanswered };
  }, [reviews]);

  const distribution = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const review of reviews) {
      counts[review.rating] = (counts[review.rating] ?? 0) + 1;
    }
    return counts;
  }, [reviews]);

  // Reviews per month + average rating per month (real data only)
  const monthly = useMemo(() => {
    const map = new Map<string, { count: number; sum: number }>();
    for (const review of reviews) {
      const key = monthKey(review.createdAt);
      const entry = map.get(key) ?? { count: 0, sum: 0 };
      entry.count += 1;
      entry.sum += review.rating;
      map.set(key, entry);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, value]) => ({
        key,
        label: monthLabel(key),
        count: value.count,
        avg: value.sum / value.count,
      }));
  }, [reviews]);

  const respondedCount = reviews.filter((r) => r.response).length;
  const responseRate =
    reviews.length > 0 ? Math.round((respondedCount / reviews.length) * 100) : 0;
  const mostRecent = reviews[0]; // sorted newest first from backend

  // Filters
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const from = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : undefined;
    const to = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : undefined;

    const result = reviews.filter((review) => {
      if (ratingFilter !== "ALL" && review.rating !== ratingFilter)
        return false;
      if (responseFilter === "RESPONDED" && !review.response) return false;
      if (responseFilter === "UNANSWERED" && review.response) return false;
      if (statusFilter !== "ALL" && review.status !== statusFilter)
        return false;
      if (propertyFilter !== "ALL" && review.property !== propertyFilter)
        return false;

      const created = new Date(review.createdAt).getTime();
      if (from !== undefined && created < from) return false;
      if (to !== undefined && created > to) return false;

      if (query) {
        const haystack = [
          review.reviewerName,
          review.title ?? "",
          review.comment,
          review.propertyDetails?.title ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortMode === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortMode === "rating_high") return b.rating - a.rating;
      if (sortMode === "rating_low") return a.rating - b.rating;
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });

    return result;
  }, [
    reviews,
    search,
    ratingFilter,
    responseFilter,
    statusFilter,
    propertyFilter,
    dateFrom,
    dateTo,
    sortMode,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [
    search,
    ratingFilter,
    responseFilter,
    statusFilter,
    propertyFilter,
    dateFrom,
    dateTo,
    sortMode,
    pageSize,
  ]);

  const hasActiveFilters =
    search.trim() !== "" ||
    ratingFilter !== "ALL" ||
    responseFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    propertyFilter !== "ALL" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    sortMode !== "newest";

  function resetFilters() {
    setSearch("");
    setRatingFilter("ALL");
    setResponseFilter("ALL");
    setStatusFilter("ALL");
    setPropertyFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setSortMode("newest");
  }

  // Details
  function openDetails(review: Review) {
    setSelected(review);
    setDetailError("");
    setResponseOpen(false);
    setResponseDraft(review.response?.text ?? "");
    setResponseError("");
    setReportOpen(false);
    setReportForm({ reason: "", description: "" });
    setReportError("");
  }

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const review = await getReview(id);
      setSelected(review);
      setReviews((current) =>
        current.map((item) => (item.id === id ? review : item))
      );
    } catch (error) {
      setDetailError(
        error instanceof ApiError
          ? error.message
          : "Unable to load review details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selected) void loadDetail(selected.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  function applyReview(updated: Review) {
    setSelected(updated);
    setReviews((current) =>
      current.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  async function handleRespond() {
    if (!selected) return;
    const text = responseDraft.trim();
    if (text.length < 10) {
      setResponseError("Response must be at least 10 characters.");
      return;
    }

    setDetailBusy(true);
    setDetailError("");
    setResponseError("");
    try {
      const updated = await respondToReview(selected.id, text);
      applyReview(updated);
      setResponseOpen(false);
      setNotice("Response published.");
    } catch (error) {
      setResponseError(
        error instanceof ApiError
          ? error.message
          : "Unable to save the response."
      );
    } finally {
      setDetailBusy(false);
    }
  }

  async function handleReport() {
    if (!selected || !reportForm.reason) return;
    if (reportForm.description.trim().length < 10) {
      setReportError("Please provide more detail (at least 10 characters).");
      return;
    }

    setDetailBusy(true);
    setDetailError("");
    setReportError("");
    try {
      const updated = await reportReview(
        selected.id,
        reportForm.reason,
        reportForm.description.trim()
      );
      applyReview(updated);
      setReportOpen(false);
      setNotice("Review reported for moderation.");
    } catch (error) {
      setReportError(
        error instanceof ApiError
          ? error.message
          : "Unable to submit the report."
      );
    } finally {
      setDetailBusy(false);
    }
  }

  const maxMonthCount = Math.max(1, ...monthly.map((m) => m.count));

  return (
    <DashboardShell
      title="Reviews & Ratings"
      description="Monitor client feedback, manage your reputation and build trust through professional service."
      role="AGENT"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-sm text-zinc-500">
            <CalendarDays size={15} className="text-zinc-600" />
            {todayLabel || " "}
          </p>
        </div>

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

        {/* Overview cards */}
        {isLoading ? (
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Skeleton className="h-[140px] lg:col-span-1" />
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[92px]" />
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {/* Average rating hero */}
            <div className={`${cardClass} col-span-2 p-5 lg:col-span-1`}>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Average rating
              </p>
              <div className="mt-2 flex items-end gap-2">
                <span className="text-4xl font-bold text-white">
                  {stats.total > 0 ? stats.avg.toFixed(1) : "—"}
                </span>
                <span className="pb-1 text-sm text-zinc-500">/ 5</span>
              </div>
              <div className="mt-2">
                <Stars rating={Math.round(stats.avg)} size={16} />
              </div>
              <p className="mt-2 text-[11px] text-zinc-500">
                {stats.total} review{stats.total === 1 ? "" : "s"} received
              </p>
            </div>

            <div className={`${cardClass} p-4`}>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <Star size={17} />
              </div>
              <p className="mt-3 text-xl font-bold text-white">{stats.total}</p>
              <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                Total reviews
              </p>
            </div>
            <div className={`${cardClass} p-4`}>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                <ThumbsUp size={17} />
              </div>
              <p className="mt-3 text-xl font-bold text-white">{stats.fiveStar}</p>
              <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                Five-star reviews
              </p>
            </div>
            <div className={`${cardClass} p-4`}>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                <ThumbsDown size={17} />
              </div>
              <p className="mt-3 text-xl font-bold text-white">{stats.fourStar}</p>
              <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                Four-star reviews
              </p>
            </div>
            <div className={`${cardClass} p-4`}>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                <MessageSquareReply size={17} />
              </div>
              <p className="mt-3 text-xl font-bold text-white">
                {stats.unanswered}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                Unanswered reviews
              </p>
            </div>
          </section>
        )}

        {/* Analytics + reputation */}
        {!isLoading && stats.total > 0 && (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Distribution */}
            <div className={`${cardClass} p-5`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <BarChart3 size={15} className="text-[#60A5FA]" />
                Rating distribution
              </h3>
              <div className="mt-4 space-y-2.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = distribution[star] ?? 0;
                  const pct =
                    stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-3">
                      <span className="flex w-10 items-center gap-1 text-xs font-medium text-zinc-400">
                        {star}
                        <Star size={11} className="fill-amber-400 text-amber-400" />
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-xs text-zinc-500">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reviews per month */}
            <div className={`${cardClass} p-5`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <BarChart3 size={15} className="text-[#60A5FA]" />
                Reviews per month
              </h3>
              {monthly.length === 0 ? (
                <p className="mt-4 text-xs text-zinc-600">
                  Not enough data yet.
                </p>
              ) : (
                <div className="mt-4 flex h-36 items-end gap-2">
                  {monthly.map((month) => (
                    <div
                      key={month.key}
                      className="flex flex-1 flex-col items-center gap-1.5"
                      title={`${month.label}: ${month.count} review${month.count === 1 ? "" : "s"}, avg ${month.avg.toFixed(1)}`}
                    >
                      <span className="text-[10px] font-semibold text-zinc-400">
                        {month.count}
                      </span>
                      <div
                        className="w-full rounded-t-md bg-[#2563EB]/80 transition hover:bg-[#2563EB]"
                        style={{
                          height: `${Math.max(8, (month.count / maxMonthCount) * 100)}%`,
                        }}
                      />
                      <span className="text-[10px] text-zinc-600">
                        {month.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reputation summary */}
            <div className={`${cardClass} p-5`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <BadgeCheck size={15} className="text-emerald-400" />
                Reputation summary
              </h3>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Overall rating</dt>
                  <dd className="flex items-center gap-1.5 font-semibold text-white">
                    {stats.avg.toFixed(1)}
                    <Star size={13} className="fill-amber-400 text-amber-400" />
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Verified reviews</dt>
                  <dd className="font-semibold text-white">
                    {reviews.filter((r) => r.verified).length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Response rate</dt>
                  <dd className="font-semibold text-white">{responseRate}%</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-zinc-500">Most recent</dt>
                  <dd className="font-semibold text-white">
                    {mostRecent ? formatDate(mostRecent.createdAt) : "—"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 border-t border-white/5 pt-3 text-[11px] leading-5 text-zinc-500">
                Respond promptly and professionally to every review. Honest,
                constructive replies build trust with future clients — never
                ask clients to change their rating.
              </p>
            </div>
          </section>
        )}

        {/* Reviews list */}
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-white">All Reviews</h2>
            <span className="rounded-full bg-[#2563EB]/15 px-2.5 py-0.5 text-xs font-semibold text-[#60A5FA]">
              {filtered.length}
            </span>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 border-b border-white/5 p-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
            <div className="relative sm:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reviewer, title or comment..."
                className={`${inputClass} pl-9`}
              />
            </div>
            <div className="relative">
              <select
                value={ratingFilter}
                onChange={(e) =>
                  setRatingFilter(
                    e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                  )
                }
                className={selectClass}
                aria-label="Filter by rating"
              >
                <option value="ALL">All ratings</option>
                {[5, 4, 3, 2, 1].map((star) => (
                  <option key={star} value={star}>
                    {star} star{star === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <select
                value={responseFilter}
                onChange={(e) =>
                  setResponseFilter(
                    e.target.value as typeof responseFilter
                  )
                }
                className={selectClass}
                aria-label="Filter by response status"
              >
                <option value="ALL">All responses</option>
                <option value="RESPONDED">Responded</option>
                <option value="UNANSWERED">Unanswered</option>
              </select>
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | ReviewStatus)
                }
                className={selectClass}
                aria-label="Filter by moderation status"
              >
                <option value="ALL">All moderation states</option>
                {REVIEW_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_META[status].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <select
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value)}
                className={selectClass}
                aria-label="Filter by property"
              >
                <option value="ALL">All properties</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className={`${inputClass} flex-1`}
                aria-label="Reviews from"
              />
              <span className="text-xs text-zinc-600">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className={`${inputClass} flex-1`}
                aria-label="Reviews until"
              />
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <select
                  value={sortMode}
                  onChange={(e) =>
                    setSortMode(e.target.value as typeof sortMode)
                  }
                  className={selectClass}
                  aria-label="Sort reviews"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="rating_high">Highest rated</option>
                  <option value="rating_low">Lowest rated</option>
                </select>
              </div>
              <div className="relative flex-1">
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className={selectClass}
                  aria-label="Rows per page"
                >
                  {[10, 25, 50].map((size) => (
                    <option key={size} value={size}>
                      {size} / page
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {hasActiveFilters && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex h-10 items-center rounded-xl border border-white/10 px-4 text-xs font-medium text-zinc-400 transition hover:border-white/20 hover:text-white"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
                <Star size={26} className="text-zinc-600" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                {reviews.length === 0
                  ? "No reviews yet"
                  : "No reviews match your filters"}
              </h3>
              <p className="mt-1 max-w-md text-xs leading-5 text-zinc-500">
                {reviews.length === 0
                  ? "Reviews appear here after clients complete eligible interactions such as property inspections or completed rental deals, according to platform policy."
                  : "Try adjusting your search or filters."}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-white/5">
                {paginated.map((review) => (
                  <button
                    key={review.id}
                    type="button"
                    onClick={() => openDetails(review)}
                    className="flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-white/[0.02] sm:px-6"
                  >
                    {review.reviewerAvatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={review.reviewerAvatar}
                        alt={review.reviewerName}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-xs font-bold text-blue-400">
                        {initialsOf(review.reviewerName)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="text-sm font-semibold text-white">
                          {review.reviewerName}
                        </p>
                        {review.verified && (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                            <BadgeCheck size={11} />
                            Verified
                          </span>
                        )}
                        <Stars rating={review.rating} size={12} />
                        <span className="text-[11px] text-zinc-600">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>
                      {review.title && (
                        <p className="mt-1 truncate text-sm font-medium text-zinc-200">
                          {review.title}
                        </p>
                      )}
                      <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-zinc-500">
                        {review.comment}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {review.propertyDetails?.title && (
                          <span className="flex items-center gap-1 text-[11px] text-zinc-600">
                            <Building2 size={10} />
                            {review.propertyDetails.title}
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_META[review.status].chip}`}
                        >
                          {STATUS_META[review.status].label}
                        </span>
                        {review.response ? (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                            <MessageSquareReply size={10} />
                            Responded
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-400">
                            Awaiting response
                          </span>
                        )}
                        {review.reportedByAgent && (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-orange-400">
                            <Flag size={10} />
                            Reported
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 px-5 py-4">
                <p className="text-xs text-zinc-500">
                  Showing {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filtered.length)} of{" "}
                  {filtered.length} reviews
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
                  <span className="px-2 text-xs text-zinc-400">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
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

      {/* Review detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close review details"
            onClick={() => setSelected(null)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-white/10 bg-[#080808] shadow-2xl">
            {detailLoading && !selected.propertyDetails ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" />
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-white">
                      {selected.reviewerName}
                    </h2>
                    <div className="mt-1 flex items-center gap-2">
                      <Stars rating={selected.rating} size={14} />
                      <span className="text-xs text-zinc-500">
                        {formatDate(selected.createdAt)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[selected.status].chip}`}
                      >
                        {STATUS_META[selected.status].label}
                      </span>
                      {selected.verified && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          Verified reviewer
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {detailError && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                      {detailError}
                    </div>
                  )}
                  {notice && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                      {notice}
                    </div>
                  )}

                  {/* Reviewer + review */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <UserRound size={15} className="text-[#60A5FA]" />
                      Review
                    </h3>
                    <div className="flex items-center gap-3">
                      {selected.reviewerAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selected.reviewerAvatar}
                          alt={selected.reviewerName}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2563EB]/15 text-sm font-bold text-blue-400">
                          {initialsOf(selected.reviewerName)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {selected.reviewerName}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {formatDateTime(selected.createdAt)}
                        </p>
                      </div>
                    </div>
                    {selected.title && (
                      <p className="mt-4 text-sm font-semibold text-white">
                        {selected.title}
                      </p>
                    )}
                    <p className="mt-2 text-sm leading-6 text-zinc-300">
                      {selected.comment}
                    </p>
                    {selected.propertyDetails && (
                      <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 p-3">
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-[#0A0A0A]">
                          {selected.propertyDetails.images?.[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={selected.propertyDetails.images[0]}
                              alt={selected.propertyDetails.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Building2 size={14} className="text-zinc-700" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">
                            {selected.propertyDetails.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                            <MapPin size={10} />
                            {selected.propertyDetails.town ?? "—"}
                          </p>
                        </div>
                        {selected.propertyDetails.slug && (
                          <Link
                            href={`/properties/${selected.propertyDetails.slug}`}
                            target="_blank"
                            className="ml-auto shrink-0 text-[11px] font-semibold text-blue-400 hover:text-blue-300"
                          >
                            View listing
                          </Link>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Response */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                        <MessageSquareReply size={15} className="text-[#60A5FA]" />
                        Your response
                      </h3>
                      {!["HIDDEN", "REJECTED"].includes(selected.status) && (
                        <button
                          type="button"
                          onClick={() => {
                            setResponseOpen((open) => !open);
                            setResponseDraft(selected.response?.text ?? "");
                            setResponseError("");
                          }}
                          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:text-white"
                        >
                          {selected.response ? (
                            <>
                              <Pencil size={12} />
                              Edit
                            </>
                          ) : (
                            <>
                              <Send size={12} />
                              Respond
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {selected.response ? (
                      <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                        <p className="text-sm leading-6 text-zinc-200">
                          {selected.response.text}
                        </p>
                        <p className="mt-2 text-[11px] text-zinc-500">
                          Responded {formatDateTime(selected.response.respondedAt)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-600">
                        You haven't responded to this review yet.
                      </p>
                    )}

                    {responseOpen && (
                      <div className="mt-4 space-y-3">
                        <textarea
                          value={responseDraft}
                          onChange={(e) => setResponseDraft(e.target.value)}
                          rows={4}
                          maxLength={2000}
                          placeholder="Write a professional, respectful reply..."
                          className="h-auto w-full rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15"
                        />
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-zinc-600">
                            Min. 10 characters ·{" "}
                            {responseDraft.trim().length}/2000
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setResponseOpen(false)}
                              disabled={detailBusy}
                              className="rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRespond()}
                              disabled={detailBusy || responseDraft.trim().length < 10}
                              className="flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
                            >
                              {detailBusy && (
                                <Loader2 size={12} className="animate-spin" />
                              )}
                              {selected.response ? "Update response" : "Publish response"}
                            </button>
                          </div>
                        </div>
                        {responseError && (
                          <p className="text-xs text-red-400">{responseError}</p>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Report */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                        <ShieldAlert size={15} className="text-orange-400" />
                        Report review
                      </h3>
                      {selected.reportedByAgent ? (
                        <span className="flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-orange-300">
                          <Flag size={10} />
                          Reported
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReportOpen((open) => !open);
                            setReportError("");
                          }}
                          className="flex items-center gap-1.5 rounded-lg border border-orange-500/30 px-3 py-1.5 text-xs font-medium text-orange-300 transition hover:bg-orange-500/10"
                        >
                          <Flag size={12} />
                          Report
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-[11px] leading-5 text-zinc-500">
                      Reports are reviewed by platform administrators. Reporting
                      does not remove the review, and legitimate negative
                      feedback should not be reported.
                    </p>
                    {reportOpen && (
                      <div className="mt-4 space-y-3">
                        <div>
                          <label className={labelClass}>Reason</label>
                          <select
                            value={reportForm.reason}
                            onChange={(e) =>
                              setReportForm((f) => ({
                                ...f,
                                reason: e.target.value as ReviewReportReason | "",
                              }))
                            }
                            className={selectClass}
                          >
                            <option value="">Select a reason...</option>
                            {REVIEW_REPORT_REASONS.map((reason) => (
                              <option key={reason.value} value={reason.value}>
                                {reason.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>Details</label>
                          <textarea
                            value={reportForm.description}
                            onChange={(e) =>
                              setReportForm((f) => ({
                                ...f,
                                description: e.target.value,
                              }))
                            }
                            rows={3}
                            minLength={10}
                            maxLength={2000}
                            placeholder="Explain what policy the review violates..."
                            className="h-auto w-full rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-[#52525B] focus:border-orange-500/60 focus:ring-4 focus:ring-orange-500/10"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReportOpen(false)}
                            disabled={detailBusy}
                            className="rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReport()}
                            disabled={
                              detailBusy ||
                              !reportForm.reason ||
                              reportForm.description.trim().length < 10
                            }
                            className="flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-500 disabled:opacity-50"
                          >
                            {detailBusy && (
                              <Loader2 size={12} className="animate-spin" />
                            )}
                            Submit report
                          </button>
                        </div>
                        {reportError && (
                          <p className="text-xs text-red-400">{reportError}</p>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Meta */}
                  <section className="rounded-2xl border border-white/10 bg-[#0F0F10] p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                      <History size={15} className="text-[#60A5FA]" />
                      Details
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                      <Field label="Rating" value={`${selected.rating} / 5`} />
                      <Field label="Review ID" value={selected.id.slice(-8).toUpperCase()} />
                      <Field label="Moderation" value={STATUS_META[selected.status].label} />
                      <Field label="Submitted" value={formatDateTime(selected.createdAt)} />
                      <Field label="Last updated" value={formatDateTime(selected.updatedAt)} />
                      {selected.response && (
                        <Field
                          label="Responded"
                          value={formatDateTime(selected.response.respondedAt)}
                        />
                      )}
                    </div>
                    {selected.status !== "PUBLISHED" && (
                      <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-2.5 text-[11px] leading-5 text-amber-200/80">
                        <MailWarning size={13} className="mt-0.5 shrink-0" />
                        This review's moderation status is managed by platform
                        administrators. You cannot approve, hide or remove
                        reviews yourself.
                      </p>
                    )}
                  </section>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </DashboardShell>
  );
}
