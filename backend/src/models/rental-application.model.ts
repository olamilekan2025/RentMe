
import mongoose, { Schema, type Document } from "mongoose";

export const RENTAL_APPLICATION_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
] as const;

export type RentalApplicationStatus =
  (typeof RENTAL_APPLICATION_STATUSES)[number];

export const ACTIVE_APPLICATION_STATUSES: RentalApplicationStatus[] = [
  "PENDING",
  "UNDER_REVIEW",
];

export const APPLICATION_HISTORY_ACTIONS = [
  "SUBMITTED",
  "STATUS_CHANGED",
  "WITHDRAWN",
] as const;

export type ApplicationHistoryAction =
  (typeof APPLICATION_HISTORY_ACTIONS)[number];

export interface ApplicationHistoryEntry {
  action: ApplicationHistoryAction;
  note?: string;
  by: mongoose.Types.ObjectId;
  at: Date;
}

export interface RentalApplicationDocument extends Document {
  reference: string;
  applicant: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  enquiry?: mongoose.Types.ObjectId;
  message?: string;
  status: RentalApplicationStatus;
  responseNote?: string;
  respondedAt?: Date;
  respondedBy?: mongoose.Types.ObjectId;
  activeKey?: string;
  history: ApplicationHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const applicationHistorySchema = new Schema<ApplicationHistoryEntry>(
  {
    action: {
      type: String,
      enum: APPLICATION_HISTORY_ACTIONS,
      required: true,
    },
    note: { type: String, trim: true, maxlength: 1000 },
    by: { type: Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const rentalApplicationSchema = new Schema<RentalApplicationDocument>(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    applicant: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    // Snapshot of the property's owner at submission time.
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    enquiry: {
      type: Schema.Types.ObjectId,
      ref: "Enquiry",
    },

    message: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    status: {
      type: String,
      enum: RENTAL_APPLICATION_STATUSES,
      default: "PENDING",
    },

    responseNote: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    respondedAt: {
      type: Date,
    },

    respondedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    // Set while the application is active (PENDING/UNDER_REVIEW) so a
    // unique sparse index can block duplicate active applications
    // for the same applicant + property.
    activeKey: {
      type: String,
      sparse: true,
      unique: true,
    },

    history: {
      type: [applicationHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

rentalApplicationSchema.index({ applicant: 1, createdAt: -1 });
rentalApplicationSchema.index({ owner: 1, status: 1, createdAt: -1 });
rentalApplicationSchema.index({ property: 1, createdAt: -1 });

const RentalApplication =
  mongoose.models.RentalApplication ||
  mongoose.model<RentalApplicationDocument>(
    "RentalApplication",
    rentalApplicationSchema
  );

export default RentalApplication;
