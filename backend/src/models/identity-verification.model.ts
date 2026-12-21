
import mongoose, { Document, Schema, Types } from "mongoose";

export const IDENTITY_VERIFICATION_STATUSES = [
  "NOT_SUBMITTED",
  "PENDING",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "EXPIRED",
] as const;

export type IdentityVerificationStatus =
  (typeof IDENTITY_VERIFICATION_STATUSES)[number];

export interface IdentityVerificationDocument extends Document {
  user: Types.ObjectId;
  provider: string;
  providerReference?: string;
  status: IdentityVerificationStatus;
  idType?: string;
  verifiedAt?: Date;
  expiresAt?: Date;
  failureReason?: string;
  reviewedBy?: Types.ObjectId;
  reviewNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const identityVerificationSchema =
  new Schema<IdentityVerificationDocument>(
    {
      user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
        index: true,
      },

      provider: {
        type: String,
        required: true,
        trim: true,
        maxlength: 50,
      },

      providerReference: {
        type: String,
        trim: true,
        maxlength: 150,
      },

      status: {
        type: String,
        enum: IDENTITY_VERIFICATION_STATUSES,
        default: "NOT_SUBMITTED",
        required: true,
        index: true,
      },

      idType: {
        type: String,
        trim: true,
        maxlength: 50,
      },

      verifiedAt: {
        type: Date,
      },

      expiresAt: {
        type: Date,
      },

      failureReason: {
        type: String,
        trim: true,
        maxlength: 1000,
      },

      reviewedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },

      reviewNotes: {
        type: String,
        trim: true,
        maxlength: 2000,
      },
    },
    {
      timestamps: true,
    }
  );

const IdentityVerification = mongoose.model<IdentityVerificationDocument>(
  "IdentityVerification",
  identityVerificationSchema
);

export default IdentityVerification;
