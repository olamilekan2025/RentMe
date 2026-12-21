
import mongoose, { Document, Schema, Types } from "mongoose";

export const DOCUMENT_CATEGORIES = [
  "IDENTITY",
  "OWNERSHIP",
  "MANAGEMENT_AGREEMENT",
  "AUTHORIZATION_LETTER",
  "COMPANY_REGISTRATION",
  "AGENCY_AFFILIATION",
  "PROFESSIONAL_REFERENCE",
  "PROPERTY_EVIDENCE",
  "OTHER",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_STATUSES = [
  "UPLOADED",
  "UNDER_REVIEW",
  "ACCEPTED",
  "REJECTED",
] as const;

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export interface VerificationDocumentDocument extends Document {
  user: Types.ObjectId;
  applicationType?: "LANDLORD" | "AGENT";
  propertyVerification?: Types.ObjectId;
  category: DocumentCategory;
  storageProvider: string;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  format?: string;
  status: DocumentStatus;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  accessCount: number;
  lastAccessedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const verificationDocumentSchema = new Schema<VerificationDocumentDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    applicationType: {
      type: String,
      enum: ["LANDLORD", "AGENT"],
    },

    propertyVerification: {
      type: Schema.Types.ObjectId,
      ref: "PropertyVerification",
    },

    category: {
      type: String,
      enum: DOCUMENT_CATEGORIES,
      required: true,
    },

    // Private storage coordinates. Never a public URL.
    storageProvider: {
      type: String,
      required: true,
      default: "cloudinary",
    },

    storageKey: {
      type: String,
      required: true,
    },

    originalFilename: {
      type: String,
      required: true,
      maxlength: 255,
    },

    mimeType: {
      type: String,
      required: true,
      maxlength: 100,
    },

    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },

    format: {
      type: String,
      trim: true,
      maxlength: 10,
    },

    status: {
      type: String,
      enum: DOCUMENT_STATUSES,
      default: "UPLOADED",
      required: true,
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    reviewedAt: {
      type: Date,
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    accessCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastAccessedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

verificationDocumentSchema.index({ user: 1, category: 1 });
verificationDocumentSchema.index({ propertyVerification: 1 });

const VerificationDocument = mongoose.model<VerificationDocumentDocument>(
  "VerificationDocument",
  verificationDocumentSchema
);

export default VerificationDocument;
