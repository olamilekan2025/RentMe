
import mongoose, { Document, Schema } from "mongoose";

export const PROPERTY_TYPES = [
  "Self Contain",
  "Mini Flat",
  "Flat",
  "Duplex",
  "Detached House",
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_STATUSES = [
  "AVAILABLE",
  "RENTED",
] as const;

export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const PROPERTY_VERIFICATION_STATES = [
  "NOT_SUBMITTED",
  "PENDING",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
] as const;

export type PropertyVerificationState =
  (typeof PROPERTY_VERIFICATION_STATES)[number];

export interface AvailabilityHistoryEntry {
  previousStatus: PropertyStatus;
  newStatus: PropertyStatus;
  note?: string;
  changedBy: mongoose.Types.ObjectId;
  changedAt: Date;
}

export interface PropertyDocument extends Document {
  owner: mongoose.Types.ObjectId;
  slug: string;
  title: string;
  description: string;
  town: string;
  address: string;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  price: number;
  rentPeriod: "year";
  images: string[];
  features: string[];
  isFeatured: boolean;
  isSample: boolean;
  status: PropertyStatus;
  verificationStatus: PropertyVerificationState;
  verifiedAt?: Date;
  verifiedBy?: mongoose.Types.ObjectId;
  availabilityHistory: AvailabilityHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const propertySchema = new Schema<PropertyDocument>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 5000,
    },

    town: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    type: {
      type: String,
      enum: PROPERTY_TYPES,
      required: true,
    },

    bedrooms: {
      type: Number,
      required: true,
      min: 0,
      max: 30,
    },

    bathrooms: {
      type: Number,
      required: true,
      min: 0,
      max: 30,
    },

    price: {
      type: Number,
      required: true,
      min: 1,
    },

    rentPeriod: {
      type: String,
      enum: ["year"],
      default: "year",
      required: true,
    },

    images: {
      type: [String],
      default: [],
      validate: {
        validator: (images: string[]) => images.length <= 20,
        message: "A property cannot have more than 20 images.",
      },
    },

    features: {
      type: [String],
      default: [],
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },

    isSample: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: PROPERTY_STATUSES,
      default: "AVAILABLE",
      required: true,
      index: true,
    },

    verificationStatus: {
      type: String,
      enum: PROPERTY_VERIFICATION_STATES,
      default: "NOT_SUBMITTED",
      required: true,
      index: true,
    },

    verifiedAt: {
      type: Date,
    },

    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    availabilityHistory: {
      type: [
        {
          previousStatus: {
            type: String,
            enum: PROPERTY_STATUSES,
            required: true,
          },
          newStatus: {
            type: String,
            enum: PROPERTY_STATUSES,
            required: true,
          },
          note: { type: String, trim: true, maxlength: 500 },
          changedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          changedAt: { type: Date, required: true },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.index({
  town: 1,
  status: 1,
});

const Property = mongoose.model<PropertyDocument>(
  "Property",
  propertySchema
);

export default Property;
