import mongoose, { Document, Schema } from "mongoose";

export const DEAL_STATUSES = [
  "LEAD",
  "NEGOTIATION",
  "AGREEMENT_PENDING",
  "PAYMENT_PENDING",
  "COMPLETED",
  "CANCELLED",
  "FAILED",
] as const;

export type DealStatus = (typeof DEAL_STATUSES)[number];

export const DEAL_TYPES = [
  "NEW_RENTAL",
  "LEASE_RENEWAL",
  "LEASE_TRANSFER",
] as const;

export type DealType = (typeof DEAL_TYPES)[number];

export const PAYMENT_PERIODS = ["MONTHLY", "QUARTERLY", "YEARLY"] as const;

export type PaymentPeriod = (typeof PAYMENT_PERIODS)[number];

export const DEAL_HISTORY_ACTIONS = [
  "CREATED",
  "STATUS_CHANGED",
  "PRICE_UPDATED",
  "NEGOTIATION_RECORDED",
  "TERMS_UPDATED",
  "UPDATED",
] as const;

export type DealHistoryAction = (typeof DEAL_HISTORY_ACTIONS)[number];

export interface DealNegotiationEntry {
  proposedPrice?: number;
  counterOffer?: number;
  landlordResponse?: string;
  agreedPrice?: number;
  notes?: string;
  date: Date;
  actor: mongoose.Types.ObjectId;
}

export interface DealHistoryEntry {
  action: DealHistoryAction;
  previousStatus?: DealStatus;
  newStatus?: DealStatus;
  previousRent?: number;
  newRent?: number;
  reason?: string;
  actor: mongoose.Types.ObjectId;
  createdAt: Date;
}

export interface DealDocument extends Document {
  reference: string;
  agent: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  client?: mongoose.Types.ObjectId;
  enquiry?: mongoose.Types.ObjectId;
  inspection?: mongoose.Types.ObjectId;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  dealType: DealType;
  agreedRent?: number;
  paymentPeriod?: PaymentPeriod;
  proposedStartDate?: Date;
  expectedCompletionDate?: Date;
  terms?: string;
  internalNotes?: string;
  status: DealStatus;
  commissionRate: number;
  negotiations: DealNegotiationEntry[];
  history: DealHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const dealSchema = new Schema<DealDocument>(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    agent: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    client: {
      type: Schema.Types.ObjectId,
      ref: "Client",
    },

    enquiry: {
      type: Schema.Types.ObjectId,
      ref: "Enquiry",
    },

    inspection: {
      type: Schema.Types.ObjectId,
      ref: "Inspection",
    },

    // Snapshot of client contact details at deal creation time.
    clientName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    clientPhone: {
      type: String,
      trim: true,
      maxlength: 30,
    },

    clientEmail: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    dealType: {
      type: String,
      enum: DEAL_TYPES,
      required: true,
    },

    agreedRent: {
      type: Number,
      min: 0,
      max: 100_000_000,
    },

    paymentPeriod: {
      type: String,
      enum: PAYMENT_PERIODS,
    },

    proposedStartDate: {
      type: Date,
    },

    expectedCompletionDate: {
      type: Date,
    },

    terms: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    internalNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    status: {
      type: String,
      enum: DEAL_STATUSES,
      default: "LEAD",
      required: true,
      index: true,
    },

    // Snapshot of the platform commission rate at deal creation.
    // Calculated server-side; agents cannot modify it.
    commissionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },

    negotiations: {
      type: [
        {
          proposedPrice: { type: Number, min: 0, max: 100_000_000 },
          counterOffer: { type: Number, min: 0, max: 100_000_000 },
          landlordResponse: {
            type: String,
            trim: true,
            maxlength: 2000,
          },
          agreedPrice: { type: Number, min: 0, max: 100_000_000 },
          notes: { type: String, trim: true, maxlength: 3000 },
          date: { type: Date, required: true },
          actor: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
        },
      ],
      default: [],
    },

    history: {
      type: [
        {
          action: {
            type: String,
            enum: DEAL_HISTORY_ACTIONS,
            required: true,
          },
          previousStatus: { type: String, enum: DEAL_STATUSES },
          newStatus: { type: String, enum: DEAL_STATUSES },
          previousRent: { type: Number },
          newRent: { type: Number },
          reason: { type: String, trim: true, maxlength: 500 },
          actor: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          createdAt: { type: Date, required: true },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

dealSchema.index({ agent: 1, status: 1, createdAt: -1 });
dealSchema.index({ agent: 1, createdAt: -1 });
dealSchema.index({ property: 1 });
dealSchema.index({ client: 1 });

const Deal =
  mongoose.models.Deal || mongoose.model<DealDocument>("Deal", dealSchema);

export default Deal;
