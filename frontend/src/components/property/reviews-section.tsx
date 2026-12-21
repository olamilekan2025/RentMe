"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MessageSquare,
  RefreshCw,
  Star,
  UserRound,
} from "lucide-react";

import { ApiError } from "@/lib/api";
import {
  getPublicPropertyReviews,
  type PublicReview,
  type PublicReviewsData,
} from "@/lib/property-reviews";

const PAGE_SIZE = 5;

function formatDate(value?: string) {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StarRow({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={size}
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

export default function PropertyReviewsSection({
  propertyId,
}: {
  propertyId: string;
}) {
  const [data, setData] = useState<PublicReviewsData | null>(null);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadFirstPage = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await getPublicPropertyReviews(propertyId, 1, PAGE_SIZE);
      setData(result);
      setReviews(result.reviews);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load reviews for this property."
      );
    } finally {
      setIsLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  async function loadMore() {
    if (!data) return;
    const nextPage = data.pagination.page + 1;
    if (nextPage > data.pagination.totalPages) return;

    setIsLoadingMore(true);
    try {
      const result = await getPublicPropertyReviews(
        propertyId,
        nextPage,
        PAGE_SIZE
      );
      setData(result);
      setReviews((prev) => [...prev, ...result.reviews]);
    } catch {
      // Keep existing reviews visible; the button remains for retry.
    } finally {
      setIsLoadingMore(false);
    }
  }

  const stats = data?.stats;
  const hasMore =
    !!data && data.pagination.page < data.pagination.totalPages;

  return (
    <section className="mt-12 border-t border-zinc-800/50 pt-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Property Reviews
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Verified feedback from tenants who rented this property.
          </p>
        </div>

        {stats && stats.total > 0 && stats.averageRating != null && (
          <div className="flex items-center gap-3 rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 px-5 py-3">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">
                {stats.averageRating.toFixed(1)}
              </p>
              <StarRow rating={Math.round(stats.averageRating)} size={13} />
            </div>
            <div className="h-10 w-px bg-zinc-800" />
            <p className="text-sm text-zinc-400">
              {stats.total} review{stats.total !== 1 ? "s" : ""}
            </p>
          </div>
        )}
      </div>

      {/* Rating distribution — published reviews only */}
      {stats && stats.total > 0 && (
        <div className="mb-8 grid gap-6 rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/60 p-6 sm:grid-cols-[minmax(0,280px)_1fr]">
          <div>
            <p className="text-sm font-semibold text-zinc-300">
              Rating breakdown
            </p>
            <div className="mt-4 space-y-2.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.distribution[star] ?? 0;
                const pct =
                  stats.total > 0
                    ? Math.round((count / stats.total) * 100)
                    : 0;
                return (
                  <div
                    key={star}
                    className="flex items-center gap-3 text-xs text-zinc-400"
                  >
                    <span className="flex w-7 items-center gap-1 font-semibold text-zinc-300">
                      {star}
                      <Star size={11} className="fill-amber-400 text-amber-400" />
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="hidden items-center justify-center sm:flex">
            <div className="text-center">
              <p className="text-5xl font-bold text-white">
                {stats.averageRating?.toFixed(1)}
              </p>
              <div className="mt-2 flex justify-center">
                <StarRow
                  rating={Math.round(stats.averageRating ?? 0)}
                  size={18}
                />
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Based on {stats.total} published review
                {stats.total !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {!isLoading && error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-6 text-center">
          <p className="text-sm text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => void loadFirstPage()}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600/80 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-600"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Empty */}
      {!isLoading && !error && stats && stats.total === 0 && (
        <div className="rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/60 px-6 py-12 text-center">
          <MessageSquare className="mx-auto text-zinc-600" size={34} />
          <h3 className="mt-4 text-base font-semibold text-white">
            No published reviews yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
            Reviews appear here after tenants share feedback and our
            moderation team publishes them.
          </p>
        </div>
      )}

      {/* Review cards */}
      {!isLoading && !error && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-2xl border border-zinc-800/50 bg-[#0A0A0A]/80 p-6 transition hover:border-zinc-700/60"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/10 ring-1 ring-blue-500/20">
                    <UserRound className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {review.reviewerName}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                </div>
                <StarRow rating={review.rating} />
              </div>

              {review.title && (
                <h3 className="mt-4 text-sm font-bold text-white">
                  {review.title}
                </h3>
              )}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-zinc-400">
                {review.comment}
              </p>

              {review.ownerResponse?.text && (
                <div className="mt-5 rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-300">
                    Response from{" "}
                    {review.ownerName ?? "the property owner"}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {review.ownerResponse.text}
                  </p>
                </div>
              )}
            </article>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={isLoadingMore}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-6 py-3 text-sm font-semibold text-zinc-200 transition hover:border-blue-500/50 hover:text-blue-300 disabled:opacity-60"
              >
                {isLoadingMore ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  `Load more reviews (${reviews.length} of ${data?.pagination.total ?? 0})`
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
