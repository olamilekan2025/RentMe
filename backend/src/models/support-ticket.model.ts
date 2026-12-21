import mongoose, { Schema, type Document, Types } from "mongoose";

export const SUPPORT_CATEGORIES = [
  "ACCOUNT_LOGIN",
  "VERIFICATION_DOCUMENTS",
  "PROPERTY_LISTINGS",
  "ENQUIRIES_CLIENTS",
  "INSPECTIONS",
  "DEALS_TRANSACTIONS",
  "COMMISSIONS",
  "AGENCY_INFORMATION",
  "PAYMENTS",
  "TECHNICAL_ISSUES",
  "OTHER",
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const SUPPORT_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;

export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number];

export const SUPPORT_TICKET_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
] as const;

export type SupportTicketStatus =
  (typeof SUPPORT_TICKET_STATUSES)[number];

export interface SupportReply {
  author: Types.ObjectId;
  isStaff: boolean;
  body: string;
  createdAt: Date;
}

export interface SupportTicketDocument extends Document {
  user: Types.ObjectId;
  subject: string;
  category: SupportCategory;
  priority: SupportPriority;
  relatedProperty?: Types.ObjectId;
  description: string;
  status: SupportTicketStatus;
  replies: SupportReply[];
  createdAt: Date;
  updatedAt: Date;
}

const supportReplySchema = new Schema<SupportReply>(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isStaff: {
      type: Boolean,
      default: false,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 5000,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const supportTicketSchema = new Schema<SupportTicketDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    category: {
      type: String,
      enum: SUPPORT_CATEGORIES,
      required: true,
    },

    priority: {
      type: String,
      enum: SUPPORT_PRIORITIES,
      default: "NORMAL",
    },

    relatedProperty: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      default: undefined,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },

    status: {
      type: String,
      enum: SUPPORT_TICKET_STATUSES,
      default: "OPEN",
    },

    replies: {
      type: [supportReplySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

supportTicketSchema.index({ user: 1, createdAt: -1 });
supportTicketSchema.index({ status: 1, createdAt: -1 });

const SupportTicket =
  mongoose.models.SupportTicket ||
  mongoose.model<SupportTicketDocument>("SupportTicket", supportTicketSchema);

export default SupportTicket;
