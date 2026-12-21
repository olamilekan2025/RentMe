"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Loader2,
  MapPin,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  listModerationReviews,
  respondToPropertyReview,
  type PropertyReview,
  type PropertyReviewStatus,
} from "@/lib/property-reviews";

const cardClass = "rounded-2xl border border-white/10 bg-[#0A0A0A]";
const inputClass =
  "w-full rounded-lg border border-zinc-700/50 bg-black/50 px-4 py-2.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20";

type StatusFilter = "ALL" | PropertyReviewStatus;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "PENDING", label: "Pending" },
  { value: "REJECTED", label: "Rejected" },
  { value: "HIDDEN", label: "Hidden" },
];

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={13}
          className={
            i < rating ? "fill-amber-400 text-amber-400" : "text-zinc-700"
          }
        />
      ))}
    </span>
  );
}

export default function LandlordReviewsPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [reviews, setReviews] = useState<PropertyReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const [respondTarget, setRespondTarget] = useState<PropertyReview | null>(
    null
  );
  const [responseText, setResponseText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReviews(await listModerationReviews());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load reviews. Please try again."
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
    return reviews.filter((review) => {
      if (statusFilter !== "ALL" && review.status !== statusFilter) {
        return false;
      }
      if (!term) return true;
      return [
        review.reviewerName,
        review.title,
        review.comment,
        review.property?.title,
        review.property?.town,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [reviews, statusFilter, search]);

  const stats = useMemo(() => {
    const published = reviews.filter((r) => r.status === "PUBLISHED");
    const avg =
      published.length > 0
        ? published.reduce((sum, r) => sum + r.rating, 0) / published.length
        : null;
    return {
      total: reviews.length,
      published: published.length,
      pending: reviews.filter((r) => r.status === "PENDING").length,
      average: avg,
    };
  }, [reviews]);

  function openRespond(review: PropertyReview) {
    setFormError(null);
    setResponseText(review.ownerResponse?.text ?? "");
    setRespondTarget(review);
  }

  async function handleRespond() {
    if (!respondTarget || submitting) return;
    const text = responseText.trim();
    if (text.length < 2) {
      setFormError("Response must be at least 2 characters.");
      return;
    }
    if (text.length > 2000) {
      setFormError("Response must be 2000 characters or fewer.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const updated = await respondToPropertyReview(respondTarget.id, text);
      setReviews((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setNotice("Your response was published with the review.");
      setRespondTarget(null);
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Unable to save your response. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <DashboardShell
        title="Reviews"
        description="See what tenants are saying about your properties."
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
        title="Reviews"
        description="See what tenants are saying about your properties."
        role="LANDLORD"
      >
        <div className={`${cardClass} px-6 py-16 text-center`}>
          <Star className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            Landlord account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Sign in with a landlord account to view reviews.
          </p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Reviews"
      description="See what tenants are saying about your properties."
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

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total reviews", value: stats.total },
            { label: "Published", value: stats.published },
            { label: "Pending review", value: stats.pending },
            {
              label: "Avg. rating",
              value: stats.average === null ? "—" : stats.average.toFixed(1),
            },
          ].map(({ label, value }) => (
            <div key={label} className={`${cardClass} p-5`}>
              <p className="text-sm text-zinc-500">{label}</p>
              <p className="mt-2 text-3xl font-extrabold text-white">{value}</p>
            </div>
          ))}
        </div>

        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-5 text-zinc-500">
          Reviews appear publicly only after moderation approves them.
          Pending, rejected and hidden reviews are visible to you here but not
          on your public listings.
        </p>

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
              </button>
            ))}
          </div>
          <div className="relative lg:w-80">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reviews or properties..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        {/* Review list */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={`${cardClass} h-40 animate-pulse`} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
              <MessageSquare size={24} className="text-zinc-600" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-white">
              {reviews.length === 0
                ? "No reviews yet"
                : "No reviews match your filters"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
              {reviews.length === 0
                ? "When tenants review your properties after a rental, their feedback will appear here for moderation."
                : "Try a different status filter or search."}
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {filtered.map((review) => (
              <li key={review.id} className={`${cardClass} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/15 text-sm font-bold text-blue-400">
                      <UserRound size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          {review.reviewerName ?? "Tenant"}
                        </h3>
                        <Stars rating={review.rating} />
                        <StatusPill status={review.status} />
                      </div>
                      {review.title && (
                        <p className="mt-1 text-sm font-medium text-zinc-200">
                          {review.title}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-zinc-500">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openRespond(review)}
                    className="rounded-lg border border-blue-500/40 bg-blue-600/10 px-3.5 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-600/20"
                  >
                    {review.ownerResponse ? "Edit response" : "Respond"}
                  </button>
                </div>

                <p className="mt-4 rounded-xl border border-white/5 bg-black/30 px-4 py-3 text-sm leading-6 text-zinc-300">
                  {review.comment}
                </p>

                {review.ownerResponse && (
                  <div className="mt-3 rounded-xl border border-blue-500/20 bg-blue-500/[0.06] px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-300">
                      Your response
                    </p>
                    <p className="mt-1 text-sm leading-6 text-zinc-300">
                      {review.ownerResponse.text}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {formatDate(review.ownerResponse.respondedAt)}
                    </p>
                  </div>
                )}

                {review.property && (
                  <Link
                    href={`/properties/${review.property.slug}`}
                    className="mt-3 flex items-center gap-2 text-[11px] text-zinc-500 transition hover:text-blue-300"
                  >
                    <Building2 size={11} className="text-[#60A5FA]" />
                    {review.property.title}
                    <MapPin size={10} />
                    {review.property.town}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Respond dialog */}
      {respondTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Respond to review"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => !submitting && setRespondTarget(null)}
            className="absolute inset-0"
          />
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#0A0A0A] p-6">
            <h2 className="text-lg font-bold text-white">
              Respond to review
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {respondTarget.reviewerName ?? "The tenant"} ·{" "}
              {respondTarget.property?.title ?? "your property"}
            </p>
            {formError && (
              <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {formError}
              </p>
            )}
            <textarea
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              maxLength={2000}
              rows={5}
              placeholder="Write a public response to this review..."
              className={`${inputClass} mt-4 resize-none`}
            />
            <p className="mt-1 text-right text-[11px] text-zinc-600">
              {responseText.length}/2000
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => setRespondTarget(null)}
                disabled={submitting}
                className="h-11 flex-1 rounded-xl border border-white/10 text-sm font-semibold text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRespond()}
                disabled={submitting}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                Publish response
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
