import mongoose, { Document, Schema } from "mongoose";

export const CLIENT_STATUSES = [
  "NEW",
  "ACTIVE",
  "CONVERTED",
  "INACTIVE",
] as const;

export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const CLIENT_INTERACTION_TYPES = [
  "CALL",
  "MEETING",
  "NOTE",
] as const;

export type ClientInteractionType =
  (typeof CLIENT_INTERACTION_TYPES)[number];

export interface ClientInteraction {
  type: ClientInteractionType;
  note: string;
  createdAt: Date;
}

export interface ClientDocument extends Document {
  agent: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phone?: string;
  preferredType?: string;
  preferredLocation?: string;
  minBudget?: number;
  maxBudget?: number;
  bedrooms?: number;
  requirements?: string;
  notes?: string;
  status: ClientStatus;
  lastInteractionAt?: Date;
  nextFollowUpAt?: Date;
  interactions: ClientInteraction[];
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<ClientDocument>(
  {
    agent: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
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
      trim: true,
      maxlength: 30,
    },

    preferredType: {
      type: String,
      trim: true,
      maxlength: 60,
    },

    preferredLocation: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    minBudget: {
      type: Number,
      min: 0,
    },

    maxBudget: {
      type: Number,
      min: 0,
    },

    bedrooms: {
      type: Number,
      min: 0,
      max: 30,
    },

    requirements: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    status: {
      type: String,
      enum: CLIENT_STATUSES,
      default: "NEW",
      required: true,
    },

    lastInteractionAt: {
      type: Date,
    },

    nextFollowUpAt: {
      type: Date,
    },

    interactions: {
      type: [
        {
          type: {
            type: String,
            enum: CLIENT_INTERACTION_TYPES,
            required: true,
          },
          note: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 2000,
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

clientSchema.index({ agent: 1, email: 1 });
clientSchema.index({ agent: 1, status: 1, createdAt: -1 });
clientSchema.index({ agent: 1, nextFollowUpAt: 1 });

const Client =
  mongoose.models.Client ||
  mongoose.model<ClientDocument>("Client", clientSchema);

export default Client;
