import mongoose, { Schema, type Document } from "mongoose";

export const CONTACT_CATEGORIES = [
  "GENERAL",
  "HOUSE_SEEKER",
  "LANDLORD",
  "AGENT",
  "TECHNICAL_SUPPORT",
  "FEEDBACK",
  "OTHER",
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

export const CONTACT_MESSAGE_STATUSES = ["NEW", "READ", "ARCHIVED"] as const;

export type ContactMessageStatus =
  (typeof CONTACT_MESSAGE_STATUSES)[number];

export interface ContactMessageDocument extends Document {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  category: ContactCategory;
  message: string;
  status: ContactMessageStatus;
  createdAt: Date;
  updatedAt: Date;
}

const contactMessageSchema = new Schema<ContactMessageDocument>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: undefined,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    category: {
      type: String,
      enum: CONTACT_CATEGORIES,
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },

    status: {
      type: String,
      enum: CONTACT_MESSAGE_STATUSES,
      default: "NEW",
    },
  },
  {
    timestamps: true,
  }
);

contactMessageSchema.index({ status: 1, createdAt: -1 });
contactMessageSchema.index({ email: 1, createdAt: -1 });

const ContactMessage =
  mongoose.models.ContactMessage ||
  mongoose.model<ContactMessageDocument>(
    "ContactMessage",
    contactMessageSchema
  );

export default ContactMessage;
