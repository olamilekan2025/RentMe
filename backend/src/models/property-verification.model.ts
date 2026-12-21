
import mongoose, { Document, Schema, Types } from "mongoose";

export const PROPERTY_VERIFICATION_STATUSES = [
  "NOT_SUBMITTED",
  "PENDING",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
] as const;

export type PropertyVerificationStatus =
  (typeof PROPERTY_VERIFICATION_STATUSES)[number];

export const PROPERTY_OWNERSHIP_TYPES = [
  "OWNER",
  "PROPERTY_MANAGER",
  "COMPANY_REPRESENTATIVE",
  "OTHER",
] as const;

export type PropertyOwnershipType =
  (typeof PROPERTY_OWNERSHIP_TYPES)[number];

export interface PropertyVerificationDocument extends Document {
  property: Types.ObjectId;
  applicant: Types.ObjectId;
  ownershipType: PropertyOwnershipType;
  status: PropertyVerificationStatus;
  submittedEvidence: Types.ObjectId[];
  reviewNotes?: string;
  rejectionReason?: string;
  reviewedBy?: Types.ObjectId;
  verifiedAt?: Date;
  reverifyAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const propertyVerificationSchema =
  new Schema<PropertyVerificationDocument>(
    {
      property: {
        type: Schema.Types.ObjectId,
        ref: "Property",
        required: true,
        index: true,
      },

      applicant: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },

      ownershipType: {
        type: String,
        enum: PROPERTY_OWNERSHIP_TYPES,
        required: true,
      },

      status: {
        type: String,
        enum: PROPERTY_VERIFICATION_STATUSES,
        default: "PENDING",
        required: true,
        index: true,
      },

      submittedEvidence: {
        type: [Schema.Types.ObjectId],
        ref: "VerificationDocument",
        default: [],
      },

      reviewNotes: {
        type: String,
        trim: true,
        maxlength: 3000,
      },

      rejectionReason: {
        type: String,
        trim: true,
        maxlength: 1000,
      },

      reviewedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },

      verifiedAt: {
        type: Date,
      },

      reverifyAt: {
        type: Date,
      },
    },
    {
      timestamps: true,
    }
  );

const PropertyVerification = mongoose.model<PropertyVerificationDocument>(
  "PropertyVerification",
  propertyVerificationSchema
);

export default PropertyVerification;
