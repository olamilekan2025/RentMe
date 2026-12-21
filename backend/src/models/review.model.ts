import mongoose, { Document, Schema, Types } from "mongoose";

export const REVIEW_STATUSES = [
  "PENDING",
  "PUBLISHED",
  "FLAGGED",
  "HIDDEN",
  "REJECTED",
] as const;

export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_REPORT_REASONS = [
  "ABUSIVE_CONTENT",
  "SPAM",
  "IMPERSONATION",
  "CONFLICT_OF_INTEREST",
  "FALSE_INFORMATION",
  "OTHER",
] as const;

export type ReviewReportReason = (typeof REVIEW_REPORT_REASONS)[number];

export interface ReviewResponse {
  text: string;
  respondedBy: Types.ObjectId;
  respondedAt: Date;
}

export interface ReviewDocument extends Document {
  agent: Types.ObjectId;
  reviewer?: Types.ObjectId;
  reviewerName: string;
  reviewerAvatar?: string;
  property?: Types.ObjectId;
  inspection?: Types.ObjectId;
  deal?: Types.ObjectId;
  rating: number;
  title?: string;
  comment: string;
  verified: boolean;
  status: ReviewStatus;
  response?: ReviewResponse;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<ReviewDocument>(
  {
    agent: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    reviewer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    // Snapshot of reviewer identity at submission time.
    reviewerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    reviewerAvatar: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      index: true,
    },

    inspection: {
      type: Schema.Types.ObjectId,
      ref: "Inspection",
    },

    deal: {
      type: Schema.Types.ObjectId,
      ref: "Deal",
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 120,
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },

    verified: {
      type: Boolean,
      default: false,
    },

    // Moderation status — only administrators/platform processes may change it.
    status: {
      type: String,
      enum: REVIEW_STATUSES,
      default: "PUBLISHED",
      required: true,
      index: true,
    },

    response: {
      text: { type: String, trim: true, maxlength: 2000 },
      respondedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      respondedAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ agent: 1, createdAt: -1 });
reviewSchema.index({ agent: 1, status: 1 });
reviewSchema.index({ agent: 1, rating: 1 });

const Review =
  mongoose.models.Review || mongoose.model<ReviewDocument>("Review", reviewSchema);

export interface ReviewReportDocument extends Document {
  review: Types.ObjectId;
  reporter: Types.ObjectId;
  reason: ReviewReportReason;
  description: string;
  status: "SUBMITTED" | "UNDER_INVESTIGATION" | "RESOLVED" | "DISMISSED";
  createdAt: Date;
  updatedAt: Date;
}

const reviewReportSchema = new Schema<ReviewReportDocument>(
  {
    review: {
      type: Schema.Types.ObjectId,
      ref: "Review",
      required: true,
      index: true,
    },

    reporter: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    reason: {
      type: String,
      enum: REVIEW_REPORT_REASONS,
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },

    status: {
      type: String,
      enum: ["SUBMITTED", "UNDER_INVESTIGATION", "RESOLVED", "DISMISSED"],
      default: "SUBMITTED",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

reviewReportSchema.index({ review: 1, reporter: 1, status: 1 });

const ReviewReport =
  mongoose.models.ReviewReport ||
  mongoose.model<ReviewReportDocument>("ReviewReport", reviewReportSchema);

export { Review, ReviewReport };
