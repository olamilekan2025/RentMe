import mongoose, { Document, Schema } from "mongoose";

export const INSPECTION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];

export const INSPECTION_HISTORY_ACTIONS = [
  "CREATED",
  "CONFIRMED",
  "RESCHEDULED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
  "OUTCOME_RECORDED",
  "UPDATED",
] as const;

export type InspectionHistoryAction =
  (typeof INSPECTION_HISTORY_ACTIONS)[number];

export const INTEREST_LEVELS = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "VERY_HIGH",
] as const;

export type InterestLevel = (typeof INTEREST_LEVELS)[number];

export interface InspectionOutcome {
  clientFeedback?: string;
  interestLevel?: InterestLevel;
  wantsToProceed?: boolean;
  followUpRequired?: boolean;
  followUpAt?: Date;
  notes?: string;
}

export interface InspectionHistoryEntry {
  action: InspectionHistoryAction;
  reason?: string;
  previousScheduledAt?: Date;
  newScheduledAt?: Date;
  actor: mongoose.Types.ObjectId;
  createdAt: Date;
}

export interface InspectionDocument extends Document {
  agent: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  client?: mongoose.Types.ObjectId;
  enquiry?: mongoose.Types.ObjectId;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  scheduledAt: Date;
  durationMinutes: number;
  location?: string;
  instructions?: string;
  internalNotes?: string;
  status: InspectionStatus;
  outcome?: InspectionOutcome;
  history: InspectionHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const inspectionSchema = new Schema<InspectionDocument>(
  {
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

    // Snapshot of client contact details at scheduling time.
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

    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },

    durationMinutes: {
      type: Number,
      required: true,
      min: 15,
      max: 480,
      default: 60,
    },

    location: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    instructions: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    internalNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    status: {
      type: String,
      enum: INSPECTION_STATUSES,
      default: "PENDING",
      required: true,
      index: true,
    },

    outcome: {
      clientFeedback: { type: String, trim: true, maxlength: 2000 },
      interestLevel: { type: String, enum: INTEREST_LEVELS },
      wantsToProceed: { type: Boolean },
      followUpRequired: { type: Boolean },
      followUpAt: { type: Date },
      notes: { type: String, trim: true, maxlength: 3000 },
    },

    history: {
      type: [
        {
          action: {
            type: String,
            enum: INSPECTION_HISTORY_ACTIONS,
            required: true,
          },
          reason: { type: String, trim: true, maxlength: 500 },
          previousScheduledAt: { type: Date },
          newScheduledAt: { type: Date },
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

inspectionSchema.index({ agent: 1, scheduledAt: -1 });
inspectionSchema.index({ agent: 1, status: 1, scheduledAt: 1 });
inspectionSchema.index({ property: 1, scheduledAt: -1 });

const Inspection =
  mongoose.models.Inspection ||
  mongoose.model<InspectionDocument>("Inspection", inspectionSchema);

export default Inspection;
