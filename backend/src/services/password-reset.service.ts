
import bcrypt from "bcryptjs";

import User from "../models/user.model";
import PasswordResetToken from "../models/password-reset-token.model";
import RefreshToken from "../models/refresh-token.model";
import {
  createSecureToken,
  hashSecureToken,
  PASSWORD_RESET_TOKEN_TTL_MS,
} from "../utils/token";
import { sendAuthEmail } from "./email.service";

export async function requestPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || user.status === "REJECTED" || user.status === "SUSPENDED") {
    return;
  }

  const rawToken = createSecureToken();
  const tokenHash = hashSecureToken(rawToken);
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS);

  await PasswordResetToken.updateMany(
    {
      user: user._id,
      usedAt: null,
    },
    {
      $set: {
        usedAt: new Date(),
      },
    }
  );

  await PasswordResetToken.create({
    user: user._id,
    tokenHash,
    expiresAt,
  });

  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
  const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  await sendAuthEmail({
    to: user.email,
    subject: "Reset your RentMe Osun password",
    text: `Reset your password using this link: ${resetUrl}\n\nThis link expires in one hour. If you did not request a password reset, ignore this email.`,
    html: `<p>Reset your RentMe Osun password using the link below.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in one hour. If you did not request a password reset, ignore this email.</p>`,
  });
}

export async function resetPassword(
  rawToken: string,
  newPassword: string
): Promise<void> {
  const tokenHash = hashSecureToken(rawToken);

  const storedToken = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  }).select("+tokenHash");

  if (!storedToken) {
    throw new Error("This password reset link is invalid or expired.");
  }

  const user = await User.findById(storedToken.user).select("+passwordHash");

  if (!user) {
    throw new Error("This password reset link is invalid or expired.");
  }

  const passwordMatches = await bcrypt.compare(newPassword, user.passwordHash);

  if (passwordMatches) {
    throw new Error("Please choose a password you have not used before.");
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  const usedAt = new Date();

  await PasswordResetToken.updateMany(
    {
      user: user._id,
      usedAt: null,
    },
    {
      $set: { usedAt },
    }
  );

  await RefreshToken.updateMany(
    {
      user: user._id,
      revokedAt: null,
    },
    {
      $set: { revokedAt: usedAt },
    }
  );
}
