import { apiRequest } from "@/lib/api";

export type ReviewStatus =
  | "PENDING"
  | "PUBLISHED"
  | "FLAGGED"
  | "HIDDEN"
  | "REJECTED";

export const REVIEW_STATUSES: ReviewStatus[] = [
  "PENDING",
  "PUBLISHED",
  "FLAGGED",
  "HIDDEN",
  "REJECTED",
];

export type ReviewReportReason =
  | "ABUSIVE_CONTENT"
  | "SPAM"
  | "IMPERSONATION"
  | "CONFLICT_OF_INTEREST"
  | "FALSE_INFORMATION"
  | "OTHER";

export const REVIEW_REPORT_REASONS: { value: ReviewReportReason; label: string }[] =
  [
    { value: "ABUSIVE_CONTENT", label: "Abusive or threatening content" },
    { value: "SPAM", label: "Spam" },
    { value: "IMPERSONATION", label: "Impersonation" },
    { value: "CONFLICT_OF_INTEREST", label: "Conflict of interest" },
    { value: "FALSE_INFORMATION", label: "False or misleading information" },
    { value: "OTHER", label: "Other policy violation" },
  ];

export interface ReviewResponse {
  text: string;
  respondedAt: string;
}

export interface ReviewPropertyDetails {
  title?: string;
  slug?: string;
  town?: string;
  address?: string;
  price?: number;
  type?: string;
  images?: string[];
}

export interface Review {
  id: string;
  agent: string;
  reviewer?: string;
  reviewerName: string;
  reviewerAvatar?: string;
  property?: string;
  inspection?: string;
  deal?: string;
  rating: number;
  title?: string;
  comment: string;
  verified: boolean;
  status: ReviewStatus;
  response?: ReviewResponse;
  reportedByAgent: boolean;
  propertyDetails?: ReviewPropertyDetails;
  createdAt: string;
  updatedAt: string;
}

export async function listReviews(): Promise<Review[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { reviews: Review[] };
  }>("/reviews/mine");

  return response.data.reviews;
}

export async function getReview(id: string): Promise<Review> {
  const response = await apiRequest<{
    success: boolean;
    data: { review: Review };
  }>(`/reviews/${id}`);

  return response.data.review;
}

export async function respondToReview(
  id: string,
  text: string
): Promise<Review> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { review: Review };
  }>(`/reviews/${id}/response`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });

  return response.data.review;
}

export async function reportReview(
  id: string,
  reason: ReviewReportReason,
  description: string
): Promise<Review> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { review: Review };
  }>(`/reviews/${id}/report`, {
    method: "POST",
    body: JSON.stringify({ reason, description }),
  });

  return response.data.review;
}
