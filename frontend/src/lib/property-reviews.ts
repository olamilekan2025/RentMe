import { apiRequest } from "@/lib/api";
import type { Rental } from "@/lib/rentals";

export const PROPERTY_REVIEW_STATUSES = [
  "PENDING",
  "PUBLISHED",
  "REJECTED",
  "HIDDEN",
] as const;

export type PropertyReviewStatus =
  (typeof PROPERTY_REVIEW_STATUSES)[number];

export interface PropertyReview {
  id: string;
  rental: string;
  rating: number;
  reviewerName?: string;
  title?: string;
  comment: string;
  status: PropertyReviewStatus;
  createdAt: string;
  updatedAt: string;
  property: {
    id: string;
    title: string;
    slug: string;
    town: string;
    address?: string;
    type?: string;
    images?: string[];
    status?: string;
  } | null;
  owner: {
    id: string;
    fullName: string;
    role: string;
  } | null;
  ownerResponse?: {
    text: string;
    respondedAt: string;
  } | null;
}

interface RawPropertyReview {
  _id: string;
  rental: string;
  rating: number;
  title?: string;
  comment: string;
  status: PropertyReviewStatus;
  createdAt: string;
  updatedAt: string;
  property: {
    _id: string;
    title: string;
    slug: string;
    town: string;
    address?: string;
    type?: string;
    images?: string[];
    status?: string;
  } | null;
  owner: {
    _id: string;
    fullName: string;
    role: string;
  } | null;
  author?: {
    _id: string;
    fullName?: string;
  } | null;
  ownerResponse?: {
    text: string;
    respondedAt: string;
  } | null;
}

function normalizeReview(raw: RawPropertyReview): PropertyReview {
  return {
    id: raw._id,
    rental: raw.rental,
    rating: raw.rating,
    reviewerName: raw.author?.fullName,
    title: raw.title,
    comment: raw.comment,
    status: raw.status,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    property: raw.property
      ? {
          id: raw.property._id,
          title: raw.property.title,
          slug: raw.property.slug,
          town: raw.property.town,
          address: raw.property.address,
          type: raw.property.type,
          images: raw.property.images,
          status: raw.property.status,
        }
      : null,
    owner: raw.owner
      ? {
          id: raw.owner._id,
          fullName: raw.owner.fullName,
          role: raw.owner.role,
        }
      : null,
    ownerResponse: raw.ownerResponse ?? null,
  };
}

export async function listMyReviews(): Promise<PropertyReview[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { reviews: RawPropertyReview[] };
  }>("/property-reviews/mine");

  return response.data.reviews.map(normalizeReview);
}

export async function submitPropertyReview(input: {
  propertyId: string;
  rentalId: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<PropertyReview> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { review: RawPropertyReview };
  }>("/property-reviews", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return normalizeReview(response.data.review);
}

export async function updateMyReview(
  reviewId: string,
  input: { rating: number; title?: string; comment: string }
): Promise<PropertyReview> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { review: RawPropertyReview };
  }>(`/property-reviews/${reviewId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return normalizeReview(response.data.review);
}

export async function deleteMyReview(
  reviewId: string
): Promise<void> {
  await apiRequest<{ success: boolean; message: string }>(
    `/property-reviews/${reviewId}`,
    { method: "DELETE" }
  );
}

// ---- Admin moderation ----

export async function listModerationReviews(): Promise<
  PropertyReview[]
> {
  const response = await apiRequest<{
    success: boolean;
    data: { reviews: RawPropertyReview[] };
  }>("/property-reviews/received/all");

  return response.data.reviews.map(normalizeReview);
}

export async function moderatePropertyReview(
  reviewId: string,
  status: PropertyReviewStatus
): Promise<PropertyReview> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { review: RawPropertyReview };
  }>(`/property-reviews/${reviewId}/moderate`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

  return normalizeReview(response.data.review);
}

// ---- Owner response ----

export async function respondToPropertyReview(
  reviewId: string,
  text: string
): Promise<PropertyReview> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { review: RawPropertyReview };
  }>(`/property-reviews/${reviewId}/response`, {
    method: "PATCH",
    body: JSON.stringify({ text }),
  });

  return normalizeReview(response.data.review);
}

// ---- Public read-only reviews ----

export interface PublicReview {
  id: string;
  rating: number;
  title?: string;
  comment: string;
  createdAt: string;
  reviewerName: string;
  ownerName?: string;
  ownerRole?: string;
  ownerResponse?: {
    text: string;
    respondedAt?: string;
  } | null;
}

export interface PublicReviewsData {
  reviews: PublicReview[];
  stats: {
    total: number;
    averageRating: number | null;
    distribution: Record<number, number>;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function getPublicPropertyReviews(
  propertyId: string,
  page = 1,
  limit = 5
): Promise<PublicReviewsData> {
  const response = await apiRequest<{
    success: boolean;
    data: PublicReviewsData;
  }>(
    `/property-reviews/property/${propertyId}?page=${page}&limit=${limit}`
  );

  return response.data;
}

/**
 * Client-side mirror of the backend eligibility rule, used only to
 * decide which rentals to offer in the review form. The backend
 * re-verifies everything on submission.
 */
export function isRentalReviewEligible(
  rental: Rental,
  reviewedRentalIds: Set<string>
): boolean {
  if (reviewedRentalIds.has(rental.id)) return false;
  if (rental.status !== "ACTIVE") return false;
  if (new Date(rental.startDate).getTime() > Date.now()) return false;
  return true;
}
