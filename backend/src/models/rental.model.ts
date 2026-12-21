
import mongoose, { Schema, type Document } from "mongoose";

export const RENT_PERIODS = [
  "MONTHLY",
  "QUARTERLY",
  "YEARLY",
] as const;

export type RentPeriod = (typeof RENT_PERIODS)[number];

// Stored lifecycle states. UPCOMING and EXPIRED are derived at read time
// from startDate/endDate — see rental.controller serializeRental.
export const RENTAL_STATUSES = [
  "ACTIVE",
  "TERMINATED",
] as const;

export type RentalStatus = (typeof RENTAL_STATUSES)[number];

export const RENTAL_HISTORY_ACTIONS = [
  "CREATED",
  "TERMINATED",
  "UPDATED",
] as const;

export type RentalHistoryAction =
  (typeof RENTAL_HISTORY_ACTIONS)[number];

export interface RentalHistoryEntry {
  action: RentalHistoryAction;
  note?: string;
  by: mongoose.Types.ObjectId;
  at: Date;
}

export interface RentalDocument extends Document {
  agreementReference: string;
  tenant: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  application?: mongoose.Types.ObjectId;
  startDate: Date;
  endDate: Date;
  rentAmount: number;
  rentPeriod: RentPeriod;
  securityDeposit?: number;
  status: RentalStatus;
  terminatedAt?: Date;
  terminatedBy?: mongoose.Types.ObjectId;
  terminationReason?: string;
  notes?: string;
  history: RentalHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const rentalHistorySchema = new Schema<RentalHistoryEntry>(
  {
    action: {
      type: String,
      enum: RENTAL_HISTORY_ACTIONS,
      required: true,
    },
    note: { type: String, trim: true, maxlength: 1000 },
    by: { type: Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const rentalSchema = new Schema<RentalDocument>(
  {
    agreementReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    tenant: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    // Property owner at the time the tenancy was established.
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    application: {
      type: Schema.Types.ObjectId,
      ref: "RentalApplication",
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    rentAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    rentPeriod: {
      type: String,
      enum: RENT_PERIODS,
      required: true,
    },

    securityDeposit: {
      type: Number,
      min: 0,
    },

    status: {
      type: String,
      enum: RENTAL_STATUSES,
      default: "ACTIVE",
    },

    terminatedAt: {
      type: Date,
    },

    terminatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    terminationReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    history: {
      type: [rentalHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

rentalSchema.index({ tenant: 1, createdAt: -1 });
rentalSchema.index({ owner: 1, status: 1, createdAt: -1 });
rentalSchema.index({ property: 1, createdAt: -1 });
rentalSchema.index({ endDate: 1 });

const Rental =
  mongoose.models.Rental ||
  mongoose.model<RentalDocument>("Rental", rentalSchema);

export default Rental;
