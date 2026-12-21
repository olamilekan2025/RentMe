import mongoose, { Schema, type Document, Types } from "mongoose";

export const NOTIFICATION_TYPES = [
  "ACCOUNT",
  "VERIFICATION",
  "SECURITY",
  "ENQUIRY",
  "LISTING",
  "INSPECTION",
  "DEAL",
  "COMMISSION",
  "REVIEW",
  "SUPPORT",
  "APPLICATION",
  "RENTAL",
  "PAYMENT",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface NotificationDocument extends Document {
  user: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  dedupeKey?: string;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<NotificationDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
      default: "ACCOUNT",
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    link: {
      type: String,
      trim: true,
      maxlength: 300,
      default: undefined,
      validate: {
        validator: (value?: string) =>
          value === undefined || value === null || value.startsWith("/"),
        message: "Link must be an internal path.",
      },
    },

    dedupeKey: {
      type: String,
      trim: true,
      maxlength: 200,
      default: undefined,
    },

    readAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1, createdAt: -1 });
// Idempotency: at most one notification per (user, dedupeKey). Documents
// without a dedupeKey are excluded so legacy/fan-out notifications are
// unaffected.
notificationSchema.index(
  { user: 1, dedupeKey: 1 },
  {
    unique: true,
    partialFilterExpression: { dedupeKey: { $exists: true } },
  }
);

const Notification =
  mongoose.models.Notification ||
  mongoose.model<NotificationDocument>("Notification", notificationSchema);

export default Notification;
