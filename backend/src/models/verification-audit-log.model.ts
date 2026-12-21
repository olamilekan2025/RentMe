
import mongoose, { Document, Schema, Types } from "mongoose";

export interface VerificationAuditLogDocument extends Document {
  actor?: Types.ObjectId;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId?: string;
  previousStatus?: string;
  newStatus?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

const verificationAuditLogSchema = new Schema<VerificationAuditLogDocument>(
  {
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    actorEmail: {
      type: String,
      trim: true,
      maxlength: 254,
    },

    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },

    targetType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
      index: true,
    },

    targetId: {
      type: String,
      trim: true,
      maxlength: 100,
      index: true,
    },

    previousStatus: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    newStatus: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    // Never store document contents, tokens, or credentials here.
    metadata: {
      type: Schema.Types.Mixed,
    },

    ipAddress: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    userAgent: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

verificationAuditLogSchema.index({ createdAt: -1 });

const VerificationAuditLog = mongoose.model<VerificationAuditLogDocument>(
  "VerificationAuditLog",
  verificationAuditLogSchema
);

export default VerificationAuditLog;
