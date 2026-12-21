
import mongoose, { Document, Schema, Types } from "mongoose";

export const FRAUD_REPORT_CATEGORIES = [
  "FAKE_PROPERTY",
  "PROPERTY_IMPERSONATION",
  "UNAUTHORIZED_AGENT",
  "UNAUTHORIZED_LANDLORD",
  "SUSPICIOUS_PAYMENT",
  "MISLEADING_PRICE",
  "FAKE_PHOTOS",
  "HARASSMENT",
  "OTHER",
] as const;

export type FraudReportCategory = (typeof FRAUD_REPORT_CATEGORIES)[number];

export const FRAUD_REPORT_STATUSES = [
  "SUBMITTED",
  "UNDER_INVESTIGATION",
  "ACTION_REQUIRED",
  "RESOLVED",
  "DISMISSED",
] as const;

export type FraudReportStatus = (typeof FRAUD_REPORT_STATUSES)[number];

export interface FraudReportDocument extends Document {
  reporter: Types.ObjectId;
  reportedUser?: Types.ObjectId;
  property?: Types.ObjectId;
  category: FraudReportCategory;
  description: string;
  contactInfo?: string;
  evidence: Types.ObjectId[];
  status: FraudReportStatus;
  resolutionNotes?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const fraudReportSchema = new Schema<FraudReportDocument>(
  {
    reporter: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    reportedUser: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      index: true,
    },

    category: {
      type: String,
      enum: FRAUD_REPORT_CATEGORIES,
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },

    contactInfo: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    evidence: {
      type: [Schema.Types.ObjectId],
      ref: "VerificationDocument",
      default: [],
    },

    status: {
      type: String,
      enum: FRAUD_REPORT_STATUSES,
      default: "SUBMITTED",
      required: true,
      index: true,
    },

    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    reviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

fraudReportSchema.index({ reporter: 1, createdAt: -1 });

const FraudReport = mongoose.model<FraudReportDocument>(
  "FraudReport",
  fraudReportSchema
);

export default FraudReport;
