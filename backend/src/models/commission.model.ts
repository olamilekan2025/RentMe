import mongoose, { Document, Schema, Types } from "mongoose";

export const COMMISSION_STATUSES = [
  "PENDING",
  "APPROVED",
  "PROCESSING",
  "PAID",
  "REJECTED",
  "REVERSED",
] as const;

export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export const COMMISSION_ARRANGEMENT_TYPES = [
  "PERCENTAGE",
  "FIXED",
  "CUSTOM",
] as const;

export type CommissionArrangementType =
  (typeof COMMISSION_ARRANGEMENT_TYPES)[number];

export const COMMISSION_HISTORY_ACTIONS = [
  "ASSIGNED",
  "STATUS_CHANGED",
  "PAYMENT_RECORDED",
  "UPDATED",
] as const;

export type CommissionHistoryAction =
  (typeof COMMISSION_HISTORY_ACTIONS)[number];

export interface CommissionPayment {
  method?: string;
  reference?: string;
  transactionReference?: string;
  paidAt?: Date;
  notes?: string;
}

export interface CommissionHistoryEntry {
  action: CommissionHistoryAction;
  previousStatus?: CommissionStatus;
  newStatus?: CommissionStatus;
  amount?: number;
  reason?: string;
  actor: Types.ObjectId;
  createdAt: Date;
}

export interface CommissionDocument extends Document {
  reference: string;
  agent: Types.ObjectId;
  deal: Types.ObjectId;
  arrangementType: CommissionArrangementType;
  percentage?: number;
  fixedAmount?: number;
  arrangementDescription?: string;
  basisAmount?: number;
  amount: number;
  currency: string;
  status: CommissionStatus;
  assignedBy: Types.ObjectId;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  rejectedReason?: string;
  reversedReason?: string;
  payment?: CommissionPayment;
  history: CommissionHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const commissionSchema = new Schema<CommissionDocument>(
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

    deal: {
      type: Schema.Types.ObjectId,
      ref: "Deal",
      required: true,
      unique: true, // one commission record per deal
      index: true,
    },

    arrangementType: {
      type: String,
      enum: COMMISSION_ARRANGEMENT_TYPES,
      required: true,
    },

    percentage: {
      type: Number,
      min: 0,
      max: 100,
    },

    fixedAmount: {
      type: Number,
      min: 0,
      max: 100_000_000,
    },

    arrangementDescription: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    // Eligible rental transaction amount the commission was calculated on.
    basisAmount: {
      type: Number,
      min: 0,
      max: 100_000_000,
    },

    // Final commission amount — snapshotted at assignment, never recalculated.
    amount: {
      type: Number,
      required: true,
      min: 0,
      max: 100_000_000,
    },

    currency: {
      type: String,
      required: true,
      default: "NGN",
      uppercase: true,
      trim: true,
    },

    status: {
      type: String,
      enum: COMMISSION_STATUSES,
      default: "PENDING",
      required: true,
      index: true,
    },

    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    approvedAt: {
      type: Date,
    },

    rejectedReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    reversedReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    payment: {
      method: { type: String, trim: true, maxlength: 100 },
      reference: { type: String, trim: true, maxlength: 100 },
      transactionReference: { type: String, trim: true, maxlength: 100 },
      paidAt: { type: Date },
      notes: { type: String, trim: true, maxlength: 1000 },
    },

    history: {
      type: [
        {
          action: {
            type: String,
            enum: COMMISSION_HISTORY_ACTIONS,
            required: true,
          },
          previousStatus: { type: String, enum: COMMISSION_STATUSES },
          newStatus: { type: String, enum: COMMISSION_STATUSES },
          amount: { type: Number },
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

commissionSchema.index({ agent: 1, status: 1, createdAt: -1 });
commissionSchema.index({ agent: 1, createdAt: -1 });
commissionSchema.index({ status: 1, createdAt: -1 });

const Commission =
  mongoose.models.Commission ||
  mongoose.model<CommissionDocument>("Commission", commissionSchema);

export default Commission;
