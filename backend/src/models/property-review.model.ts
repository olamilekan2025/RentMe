
import mongoose, { Schema, type Document } from "mongoose";

export const PROPERTY_REVIEW_STATUSES = [
  "PENDING",
  "PUBLISHED",
  "REJECTED",
  "HIDDEN",
] as const;

export type PropertyReviewStatus =
  (typeof PROPERTY_REVIEW_STATUSES)[number];

export interface PropertyReviewResponse {
  text: string;
  respondedBy: mongoose.Types.ObjectId;
  respondedAt: Date;
}

export interface PropertyReviewDocument extends Document {
  author: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  rental: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  rating: number;
  title?: string;
  comment: string;
  status: PropertyReviewStatus;
  ownerResponse?: PropertyReviewResponse;
  createdAt: Date;
  updatedAt: Date;
}

const propertyReviewSchema = new Schema<PropertyReviewDocument>(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    // The tenancy this review is based on. Unique — one review per rental.
    rental: {
      type: Schema.Types.ObjectId,
      ref: "Rental",
      required: true,
      unique: true,
    },

    // Property owner at submission time.
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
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

    // Moderation status — only SUPER_ADMIN may change it.
    status: {
      type: String,
      enum: PROPERTY_REVIEW_STATUSES,
      default: "PENDING",
      required: true,
    },

    ownerResponse: {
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

propertyReviewSchema.index({ author: 1, createdAt: -1 });
propertyReviewSchema.index({ property: 1, status: 1, createdAt: -1 });
propertyReviewSchema.index({ owner: 1, status: 1, createdAt: -1 });

const PropertyReview =
  mongoose.models.PropertyReview ||
  mongoose.model<PropertyReviewDocument>(
    "PropertyReview",
    propertyReviewSchema
  );

export default PropertyReview;
