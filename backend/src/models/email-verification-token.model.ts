import mongoose, { Document, Schema, Types } from "mongoose";

export interface EmailVerificationTokenDocument extends Document {
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const emailVerificationTokenSchema =
  new Schema<EmailVerificationTokenDocument>(
    {
      user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },
      tokenHash: {
        type: String,
        required: true,
        unique: true,
        select: false,
      },
      expiresAt: {
        type: Date,
        required: true,
      },
      usedAt: {
        type: Date,
      },
    },
    {
      timestamps: true,
    }
  );

emailVerificationTokenSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const EmailVerificationToken = mongoose.model<EmailVerificationTokenDocument>(
  "EmailVerificationToken",
  emailVerificationTokenSchema
);

export default EmailVerificationToken;
