import mongoose, { Document, Schema, Types } from "mongoose";

export const EXPENSE_CATEGORIES = [
  "REPAIRS_MAINTENANCE",
  "CLEANING",
  "SECURITY",
  "UTILITIES",
  "PROPERTY_MANAGEMENT",
  "INSURANCE",
  "TAXES_LEVIES",
  "RENOVATION",
  "OTHER",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_PAYMENT_METHODS = [
  "CASH",
  "BANK_TRANSFER",
  "CARD",
  "MOBILE_MONEY",
  "OTHER",
] as const;

export type ExpensePaymentMethod =
  (typeof EXPENSE_PAYMENT_METHODS)[number];

// Financial records are never hard-deleted. VOID preserves the audit trail
// while excluding the record from totals.
export const EXPENSE_STATUSES = ["ACTIVE", "VOID"] as const;

export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

export interface ExpenseDocument extends Document {
  reference: string;
  owner: Types.ObjectId;
  property: Types.ObjectId;
  category: ExpenseCategory;
  description: string;
  amount: number;
  currency: "NGN";
  expenseDate: Date;
  paymentMethod: ExpensePaymentMethod;
  receiptKey?: string;
  receiptFormat?: string;
  receiptFilename?: string;
  recordedBy: Types.ObjectId;
  status: ExpenseStatus;
  voidedAt?: Date;
  voidedBy?: Types.ObjectId;
  voidReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<ExpenseDocument>(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },

    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
      max: 100_000_000,
    },

    currency: {
      type: String,
      enum: ["NGN"],
      default: "NGN",
      required: true,
    },

    expenseDate: {
      type: Date,
      required: true,
    },

    paymentMethod: {
      type: String,
      enum: EXPENSE_PAYMENT_METHODS,
      required: true,
    },

    receiptKey: {
      type: String,
      trim: true,
    },

    receiptFormat: {
      type: String,
      trim: true,
    },

    receiptFilename: {
      type: String,
      trim: true,
      maxlength: 255,
    },

    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: EXPENSE_STATUSES,
      default: "ACTIVE",
      required: true,
      index: true,
    },

    voidedAt: {
      type: Date,
    },

    voidedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    voidReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

expenseSchema.index({ owner: 1, expenseDate: -1 });
expenseSchema.index({ property: 1, expenseDate: -1 });

export default mongoose.model<ExpenseDocument>("Expense", expenseSchema);
