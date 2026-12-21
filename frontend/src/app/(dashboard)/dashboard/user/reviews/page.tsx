"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Eye,
  Home,
  MapPin,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  deleteMyReview,
  isRentalReviewEligible,
  listMyReviews,
  submitPropertyReview,
  updateMyReview,
  type PropertyReview,
  type PropertyReviewStatus,
} from "@/lib/property-reviews";
import { listMyRentals, type Rental } from "@/lib/rentals";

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

function StarRating({
  rating,
  onChange,
  size = 18,
}: {
  rating: number;
  onChange?: (value: number) => void;
  size?: number;
}) {
  return (
    <div className="flex items-center gap-1" role={onChange ? "radiogroup" : undefined} aria-label={onChange ? "Rating" : undefined}>
      {[1, 2, 3, 4, 5].map((value) => (
        <button
          key={value}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(value)}
          aria-label={`${value} star${value > 1 ? "s" : ""}`}
          className={onChange ? "cursor-pointer transition hover:scale-110" : "cursor-default"}
        >
          <Star
            size={size}
            className={
              value <= rating
                ? "fill-amber-400 text-amber-400"
                : "text-zinc-600"
            }
          />
        </button>
      ))}
    </div>
  );
}

export default function UserReviewsPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth();

  const [reviews, setReviews] = useState<PropertyReview[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PropertyReview | null>(null);

  // Review form state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PropertyReview | null>(null);
  const [formRentalId, setFormRentalId] = useState("");
  const [formRating, setFormRating] = useState(0);
  const [formTitle, setFormTitle] = useState("");
  const [formComment, setFormComment] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || user.role !== "USER" || !accessToken) {
      setReviews([]);
      setRentals([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const [reviewList, rentalList] = await Promise.all([
        listMyReviews(),
        listMyRentals().catch(() => [] as Rental[]),
      ]);
      setReviews(reviewList);
      setRentals(rentalList);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your reviews. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, user, accessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  // Rentals already reviewed — one review per rental.
  const reviewedRentalIdSet = useMemo(
    () => new Set(reviews.map((r) => r.rental)),
    [reviews]
  );

  const eligibleRentals = useMemo(
    () =>
      rentals.filter((rental) =>
        isRentalReviewEligible(rental, reviewedRentalIdSet)
      ),
    [rentals, reviewedRentalIdSet]
  );

  const stats = useMemo(() => {
    const published = reviews.filter((r) => r.status === "PUBLISHED");
    const pending = reviews.filter((r) => r.status === "PENDING");
    const rated = reviews.filter((r) => r.rating > 0);
    const avg =
      rated.length > 0
        ? rated.reduce((sum, r) => sum + r.rating, 0) / rated.length
        : 0;
    return {
      total: reviews.length,
      published: published.length,
      pending: pending.length,
      average: avg,
    };
  }, [reviews]);

  // Status filter + search run locally over the loaded records.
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

  function openCreateForm() {
    setEditing(null);
    setFormRentalId(eligibleRentals[0]?.id ?? "");
    setFormRating(0);
    setFormTitle("");
    setFormComment("");
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(review: PropertyReview) {
    setEditing(review);
    setFormRentalId("");
    setFormRating(review.rating);
    setFormTitle(review.title ?? "");
    setFormComment(review.comment);
    setFormError("");
    setFormOpen(true);
  }

  async function handleSubmitReview(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!editing && !formRentalId) {
      setFormError("Please select the rental you are reviewing.");
      return;
    }
    if (formRating < 1 || formRating > 5) {
      setFormError("Please choose a rating between 1 and 5 stars.");
      return;
    }
    if (formComment.trim().length < 10) {
      setFormError("Your review must be at least 10 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editing) {
        const updated = await updateMyReview(editing.id, {
          rating: formRating,
          title: formTitle.trim() || undefined,
          comment: formComment.trim(),
        });
        setReviews((prev) =>
          prev.map((r) => (r.id === updated.id ? updated : r))
        );
        setSelected((prev) =>
          prev && prev.id === updated.id ? updated : prev
        );
        setFormSuccess("Your review has been updated.");
      } else {
        const created = await submitPropertyReview({
          propertyId:
            eligibleRentals.find((r) => r.id === formRentalId)
              ?.property?.id ?? "",
          rentalId: formRentalId,
          rating: formRating,
          title: formTitle.trim() || undefined,
          comment: formComment.trim(),
        });
        setReviews((prev) => [created, ...prev]);
        setFormSuccess(
          "Your review has been submitted and is pending moderation."
        );
      }
      setTimeout(() => {
        setFormOpen(false);
        setFormSuccess("");
      }, 1200);
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Unable to submit your review. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(review: PropertyReview) {
    setDeleteError("");
    setDeletingId(review.id);
    try {
      await deleteMyReview(review.id);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      setSelected(null);
      setConfirmDelete(false);
    } catch (err) {
      setDeleteError(
        err instanceof ApiError
          ? err.message
          : "Unable to delete this review. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (authLoading) {
    return (
      <DashboardShell
        title="Reviews & Ratings"
        description="Share your rental experiences and manage your property reviews."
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
        title="Reviews & Ratings"
        description="Share your rental experiences and manage your property reviews."
        role="USER"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] px-6 py-16 text-center">
          <Star className="mx-auto text-zinc-500" size={38} />
          <h2 className="mt-5 text-xl font-bold text-white">
            House seeker account required
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Please sign in with a house seeker account to manage your
            reviews.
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
    { label: "Total Reviews", value: stats.total, icon: Star },
    { label: "Published", value: stats.published, icon: Eye },
    { label: "Pending", value: stats.pending, icon: CalendarDays },
    {
      label: "Average Rating",
      value: stats.average > 0 ? stats.average.toFixed(1) : "—",
      icon: Star,
    },
  ];

  return (
    <DashboardShell
      title="Reviews & Ratings"
      description="Share your rental experiences and manage your property reviews."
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

        {/* Actions bar */}
        <div className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}>
          <p className="text-xs leading-5 text-zinc-500">
            You can review a property once your rental agreement is
            active. Reviews are moderated before they are published.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            disabled={eligibleRentals.length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Star size={16} />
            Write a review
          </button>
        </div>
        {eligibleRentals.length === 0 && !isLoading && (
          <p className="-mt-3 text-xs text-zinc-600">
            No eligible rentals right now — reviews unlock once a
            confirmed tenancy has started.{" "}
            <Link
              href="/dashboard/user/rentals"
              className="font-semibold text-blue-400 hover:text-blue-300"
            >
              View my rentals
            </Link>
          </p>
        )}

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
                placeholder="Search by property, title or comment..."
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
                className="h-56 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0F0F10]"
              />
            ))}
          </div>
        )}

        {/* List */}
        {!isLoading && !error && filtered.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((review) => {
              const property = review.property;
              const cover = property?.images?.[0];

              return (
                <article
                  key={review.id}
                  className={`${cardClass} overflow-hidden transition hover:border-zinc-700/60`}
                >
                  <div className="relative h-36 bg-zinc-900">
                    {cover ? (
                      <img
                        src={cover}
                        alt={property?.title ?? "Property"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Building2 className="h-9 w-9 text-zinc-700" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <StatusPill status={review.status} />
                    </div>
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
                        </p>
                      </div>
                      <StarRating rating={review.rating} size={15} />
                    </div>

                    {review.title && (
                      <p className="mt-3 truncate text-sm font-semibold text-zinc-200">
                        {review.title}
                      </p>
                    )}
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">
                      {review.comment}
                    </p>

                    <div className="mt-3 space-y-1 border-t border-white/[0.06] pt-3 text-xs text-zinc-500">
                      <p className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                        Submitted {formatDate(review.createdAt)}
                      </p>
                      {review.owner && (
                        <p className="flex items-center gap-1.5">
                          <UserRound className="h-3.5 w-3.5 shrink-0" />
                          {review.owner.fullName}
                          {review.owner.role === "AGENT"
                            ? " (Agent)"
                            : " (Landlord)"}
                        </p>
                      )}
                    </div>

                    {review.ownerResponse && (
                      <p className="mt-3 rounded-lg border border-blue-500/20 bg-blue-500/5 px-3 py-2 text-[11px] leading-4 text-blue-200/80">
                        Owner responded
                      </p>
                    )}

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(review);
                          setConfirmDelete(false);
                          setDeleteError("");
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-blue-500/50 hover:text-blue-300"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                      {review.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => openEditForm(review)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-blue-500/50 hover:text-blue-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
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
            {reviews.length === 0 ? (
              <>
                <Star className="mx-auto text-zinc-500" size={40} />
                <h2 className="mt-5 text-xl font-bold text-white">
                  No reviews yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                  When you share feedback about an eligible rental, your
                  reviews will appear here.
                </p>
                {eligibleRentals.length > 0 ? (
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Write your first review
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <>
                    <p className="mx-auto mt-3 max-w-md text-xs leading-5 text-zinc-600">
                      Reviews become available once a confirmed rental
                      agreement is active. Approved applications alone do
                      not qualify.
                    </p>
                    <Link
                      href="/properties"
                      className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                      Browse Properties
                      <ArrowRight size={16} />
                    </Link>
                  </>
                )}
              </>
            ) : (
              <>
                <Search className="mx-auto text-zinc-500" size={36} />
                <h2 className="mt-5 text-xl font-bold text-white">
                  No reviews match your filters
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

      {/* Review form dialog (create / edit) */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => !isSubmitting && setFormOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? "Edit review" : "Write a review"}
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="text-lg font-bold text-white">
                {editing ? "Edit review" : "Write a review"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={isSubmitting}
                aria-label="Close"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4 px-6 py-5">
              {!editing && (
                <div>
                  <label
                    htmlFor="review-rental"
                    className="mb-2 block text-sm text-zinc-300"
                  >
                    Rental property
                  </label>
                  <select
                    id="review-rental"
                    required
                    value={formRentalId}
                    onChange={(e) => setFormRentalId(e.target.value)}
                    className={inputClass}
                  >
                    {eligibleRentals.map((rental) => (
                      <option key={rental.id} value={rental.id}>
                        {rental.property?.title ?? "Property"} —{" "}
                        {rental.agreementReference}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <span className="mb-2 block text-sm text-zinc-300">
                  Your rating
                </span>
                <StarRating rating={formRating} onChange={setFormRating} size={26} />
              </div>

              <div>
                <label
                  htmlFor="review-title"
                  className="mb-2 block text-sm text-zinc-300"
                >
                  Review title{" "}
                  <span className="text-zinc-500">(optional)</span>
                </label>
                <input
                  id="review-title"
                  type="text"
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Sum up your experience"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="mb-2 block text-sm text-zinc-300"
                >
                  Your review
                </label>
                <textarea
                  id="review-comment"
                  required
                  rows={5}
                  maxLength={2000}
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  placeholder="Share details about the property, the landlord/agent and your overall experience..."
                  className={`${inputClass} resize-none`}
                />
                <p className="mt-1 text-right text-[11px] text-zinc-600">
                  {formComment.length}/2000
                </p>
              </div>

              {formError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {formSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-500 hover:to-blue-400 hover:shadow-xl hover:shadow-blue-500/40 disabled:opacity-60"
              >
                <Star size={17} />
                {isSubmitting
                  ? "Submitting..."
                  : editing
                    ? "Save changes"
                    : "Submit review"}
              </button>

              <p className="text-center text-xs leading-5 text-zinc-500">
                Reviews are checked by our moderation team before being
                published. One review per rental.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* Detail dialog */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => {
            setSelected(null);
            setConfirmDelete(false);
            setDeleteError("");
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Review details"
            className={`${cardClass} w-full max-w-lg overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="text-lg font-bold text-white">
                Review details
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setConfirmDelete(false);
                  setDeleteError("");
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
                <StarRating rating={selected.rating} size={18} />
              </div>

              <div>
                <h3 className="text-base font-bold text-white">
                  {selected.property?.title ?? "Property unavailable"}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500">
                  <MapPin className="h-4 w-4" />
                  {selected.property?.town ?? "—"}
                </p>
              </div>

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

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                  <dt className="text-xs text-zinc-500">Submitted</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {formatDate(selected.createdAt)}
                  </dd>
                </div>
                {selected.owner && (
                  <div className="rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3">
                    <dt className="text-xs text-zinc-500">Reviewed property owned by</dt>
                    <dd className="mt-1 font-semibold text-white">
                      {selected.owner.fullName}
                    </dd>
                  </div>
                )}
              </dl>

              {selected.status === "PENDING" && (
                <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs leading-5 text-amber-200/90">
                  This review is awaiting moderation. You can edit or
                  delete it until it is reviewed.
                </p>
              )}
              {selected.status === "REJECTED" && (
                <p className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-xs leading-5 text-red-200/90">
                  This review was not published after moderation.
                </p>
              )}

              {selected.ownerResponse && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-300">
                    Response from {selected.owner?.fullName ?? "the owner"}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {selected.ownerResponse.text}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">
                    {formatDate(selected.ownerResponse.respondedAt)}
                  </p>
                </div>
              )}

              {deleteError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {deleteError}
                </p>
              )}

              <div className="flex gap-2">
                {selected.status === "PENDING" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      openEditForm(selected);
                    }}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-blue-500/50 hover:text-blue-300"
                  >
                    <Pencil size={15} />
                    Edit review
                  </button>
                )}
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/10"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                ) : (
                  <div className="flex flex-1 gap-2">
                    <button
                      type="button"
                      disabled={deletingId === selected.id}
                      onClick={() => void handleDelete(selected)}
                      className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
                    >
                      {deletingId === selected.id
                        ? "Deleting..."
                        : "Confirm delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600"
                    >
                      Keep
                    </button>
                  </div>
                )}
              </div>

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
