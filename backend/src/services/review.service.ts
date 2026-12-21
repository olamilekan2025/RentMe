import { Types } from "mongoose";

import { Review, ReviewReport } from "../models/review.model";

export interface ReviewResponseInput {
  text: string;
}

export interface ReviewReportInput {
  reason: string;
  description: string;
}

function serializeReview(
  review: {
    _id: unknown;
    agent: unknown;
    reviewer?: unknown;
    reviewerName: string;
    reviewerAvatar?: string;
    property?: unknown;
    inspection?: unknown;
    deal?: unknown;
    rating: number;
    title?: string;
    comment: string;
    verified: boolean;
    status: string;
    response?: {
      text?: string;
      respondedBy?: unknown;
      respondedAt?: Date;
    };
    createdAt: Date;
    updatedAt: Date;
  },
  populated?: {
    property?: {
      title?: string;
      slug?: string;
      town?: string;
      address?: string;
      price?: number;
      type?: string;
      images?: string[];
    } | null;
  },
  agentReported = false
) {
  return {
    id: String(review._id),
    agent: String(review.agent),
    reviewer: review.reviewer ? String(review.reviewer) : undefined,
    reviewerName: review.reviewerName,
    reviewerAvatar: review.reviewerAvatar,
    property: review.property ? String(review.property) : undefined,
    inspection: review.inspection ? String(review.inspection) : undefined,
    deal: review.deal ? String(review.deal) : undefined,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    verified: review.verified,
    status: review.status,
    response: review.response?.text
      ? {
          text: review.response.text,
          respondedAt: review.response.respondedAt,
        }
      : undefined,
    reportedByAgent: agentReported,
    propertyDetails: populated?.property ?? undefined,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

export async function listReviews(agentId: string) {
  const reviews = await Review.find({
    agent: new Types.ObjectId(agentId),
  })
    .populate("property", "title slug town address price type images")
    .sort({ createdAt: -1 });

  // Which reviews has this agent already reported?
  const reportedIds = await ReviewReport.find({
    reporter: new Types.ObjectId(agentId),
    status: { $in: ["SUBMITTED", "UNDER_INVESTIGATION"] },
  }).select("review");
  const reportedSet = new Set(reportedIds.map((r) => String(r.review)));

  return reviews.map((review) =>
    serializeReview(review, {
      property: review.property as never,
    }, reportedSet.has(String(review._id)))
  );
}

export async function getReview(agentId: string, id: string) {
  const review = await Review.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  }).populate("property");

  if (!review) throw new Error("REVIEW_NOT_FOUND");

  const existingReport = await ReviewReport.findOne({
    review: review._id,
    reporter: new Types.ObjectId(agentId),
    status: { $in: ["SUBMITTED", "UNDER_INVESTIGATION"] },
  });

  return serializeReview(review, {
    property: review.property as never,
  }, Boolean(existingReport));
}

export async function respondToReview(
  agentId: string,
  id: string,
  input: ReviewResponseInput
) {
  const review = await Review.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  });

  if (!review) throw new Error("REVIEW_NOT_FOUND");
  if (["HIDDEN", "REJECTED"].includes(review.status)) {
    throw new Error("REVIEW_NOT_RESPONDABLE");
  }

  const text = input.text.trim();
  if (text.length < 10) {
    throw new Error("RESPONSE_TOO_SHORT");
  }

  // Single response per review — agents may edit their own response.
  review.response = {
    text,
    respondedBy: new Types.ObjectId(agentId),
    respondedAt: new Date(),
  };

  await review.save();
  return serializeReview(review);
}

export async function reportReview(
  agentId: string,
  id: string,
  input: ReviewReportInput
) {
  const review = await Review.findOne({
    _id: id,
    agent: new Types.ObjectId(agentId),
  }).select("_id");

  if (!review) throw new Error("REVIEW_NOT_FOUND");

  const existing = await ReviewReport.findOne({
    review: review._id,
    reporter: new Types.ObjectId(agentId),
    status: { $in: ["SUBMITTED", "UNDER_INVESTIGATION"] },
  });

  if (existing) throw new Error("REPORT_EXISTS");

  const description = input.description.trim();
  if (description.length < 10) {
    throw new Error("DESCRIPTION_TOO_SHORT");
  }

  await ReviewReport.create({
    review: review._id,
    reporter: new Types.ObjectId(agentId),
    reason: input.reason,
    description,
    status: "SUBMITTED",
  });

  // Reporting never removes or hides the review — moderation is admin-only.
  return getReview(agentId, id);
}
