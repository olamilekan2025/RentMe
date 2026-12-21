
import mongoose, { Schema, type Document } from "mongoose";

export const ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "VIEWING_SCHEDULED",
  "RESOLVED",
  "CLOSED",
] as const;

export type EnquiryStatus =
  (typeof ENQUIRY_STATUSES)[number];

export interface EnquiryDocument extends Document {
  property: mongoose.Types.ObjectId;
  houseSeeker: mongoose.Types.ObjectId;
  recipient: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  createdAt: Date;
  updatedAt: Date;
}

const enquirySchema = new Schema<EnquiryDocument>(
  {
    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    houseSeeker: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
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
      required: true,
      trim: true,
      maxlength: 30,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },

    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: "NEW",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient enquiry lookups.
enquirySchema.index({ houseSeeker: 1, createdAt: -1 });
enquirySchema.index({ recipient: 1, status: 1, createdAt: -1 });
enquirySchema.index({ property: 1, createdAt: -1 });

const Enquiry =
  mongoose.models.Enquiry ||
  mongoose.model<EnquiryDocument>("Enquiry", enquirySchema);

export default Enquiry;
