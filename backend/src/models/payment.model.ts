
import mongoose, { Schema, type Document } from "mongoose";

export const PAYMENT_PURPOSES = [
  "RENT",
  "SECURITY_DEPOSIT",
  "SERVICE_FEE",
  "OTHER",
] as const;

export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number];

// No online gateway is integrated. Records are created server-side by
// authorised landlord/agent/admin accounts for payments settled outside
// the platform (cash, bank transfer, etc.). Statuses reflect recorded
// outcomes only — nothing is marked successful without a real record.
export const PAYMENT_STATUSES = [
  "SUCCESSFUL",
  "PENDING",
  "FAILED",
  "REFUNDED",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_PROVIDERS = [
  "OFFLINE",
  "BANK_TRANSFER",
  "CASH",
  "OTHER",
] as const;

export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export interface PaymentDocument extends Document {
  paymentReference: string;
  tenant: mongoose.Types.ObjectId;
  rental: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  amount: number;
  currency: "NGN";
  purpose: PaymentPurpose;
  status: PaymentStatus;
  provider: PaymentProvider;
  providerReference?: string;
  paidAt?: Date;
  note?: string;
  recordedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<PaymentDocument>(
  {
    paymentReference: {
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

    rental: {
      type: Schema.Types.ObjectId,
      ref: "Rental",
      required: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    // Property owner at the time the payment was recorded.
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      enum: ["NGN"],
      default: "NGN",
    },

    purpose: {
      type: String,
      enum: PAYMENT_PURPOSES,
      required: true,
    },

    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      required: true,
    },

    provider: {
      type: String,
      enum: PAYMENT_PROVIDERS,
      required: true,
    },

    // External reference supplied by the recorder (e.g. bank transfer
    // reference). Never a gateway transaction ID — no gateway exists.
    providerReference: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    paidAt: {
      type: Date,
    },

    note: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ tenant: 1, createdAt: -1 });
paymentSchema.index({ owner: 1, status: 1, createdAt: -1 });
paymentSchema.index({ rental: 1, createdAt: -1 });
paymentSchema.index({ property: 1, createdAt: -1 });
// Prevent the same external reference being recorded twice.
paymentSchema.index(
  { providerReference: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: {
      providerReference: { $type: "string", $ne: "" },
    },
  }
);

const Payment =
  mongoose.models.Payment ||
  mongoose.model<PaymentDocument>("Payment", paymentSchema);

export default Payment;
