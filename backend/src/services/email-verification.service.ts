
// import { Types } from "mongoose";

// import User from "../models/user.model";
// import EmailVerificationToken from "../models/email-verification-token.model";
// import {
//   createSecureToken,
//   hashSecureToken,
//   EMAIL_VERIFICATION_TOKEN_TTL_MS,
// } from "../utils/token";
// import { sendAuthEmail } from "./email.service";

// function getVerificationUrl(rawToken: string): string {
//   const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
//   return `${frontendUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
// }

// export async function sendEmailVerification(
//   user: { _id: Types.ObjectId; email: string; emailVerifiedAt?: Date }
// ): Promise<void> {
//   if (user.emailVerifiedAt) {
//     return;
//   }

//   const rawToken = createSecureToken();
//   const tokenHash = hashSecureToken(rawToken);
//   const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TOKEN_TTL_MS);

//   await EmailVerificationToken.updateMany(
//     {
//       user: user._id,
//       usedAt: null,
//     },
//     {
//       $set: {
//         usedAt: new Date(),
//       },
//     }
//   );

//   await EmailVerificationToken.create({
//     user: user._id,
//     tokenHash,
//     expiresAt,
//   });

//   const verificationUrl = getVerificationUrl(rawToken);

//   await sendAuthEmail({
//     to: user.email,
//     subject: "Verify your RentMe Osun email",
//     text: `Verify your email using this link: ${verificationUrl}\n\nThis link expires in 24 hours.`,
//     html: `<p>Verify your RentMe Osun email using the link below.</p><p><a href="${verificationUrl}">Verify email</a></p><p>This link expires in 24 hours.</p>`,
//   });
// }

// export async function verifyEmail(rawToken: string): Promise<void> {
//   const tokenHash = hashSecureToken(rawToken);

//   const storedToken = await EmailVerificationToken.findOneAndUpdate(
//     {
//       tokenHash,
//       usedAt: null,
//       expiresAt: { $gt: new Date() },
//     },
//     {
//       $set: {
//         usedAt: new Date(),
//       },
//     },
//     {
//       new: true,
//     }
//   ).select("+tokenHash");

//   if (!storedToken) {
//     throw new Error("This verification link is invalid or expired.");
//   }

//   const user = await User.findById(storedToken.user);

//   if (!user) {
//     throw new Error("This verification link is invalid or expired.");
//   }

//   user.emailVerifiedAt = new Date();
//   await user.save();
// }

// export async function resendEmailVerification(email: string): Promise<void> {
//   const normalizedEmail = email.trim().toLowerCase();
//   const user = await User.findOne({ email: normalizedEmail });

//   if (!user || user.emailVerifiedAt) {
//     return;
//   }

//   await sendEmailVerification(user);
// }




import { Types } from "mongoose";

import User from "../models/user.model";
import EmailVerificationToken from "../models/email-verification-token.model";
import {
  createSecureToken,
  hashSecureToken,
  EMAIL_VERIFICATION_TOKEN_TTL_MS,
} from "../utils/token";
import { sendAuthEmail } from "./email.service";

function getVerificationUrl(rawToken: string): string {
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${frontendUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
}


export async function sendEmailVerification(
  user: { _id: Types.ObjectId; email: string; emailVerifiedAt?: Date }
): Promise<void> {
  if (user.emailVerifiedAt) {
    return;
  }

  const recipient = process.env.EMAIL_VERIFICATION_RECIPIENT;

  if (!recipient) {
    throw new Error("Email verification recipient is not configured.");
  }

  const rawToken = createSecureToken();
  const tokenHash = hashSecureToken(rawToken);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TOKEN_TTL_MS);

  await EmailVerificationToken.updateMany(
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

  await EmailVerificationToken.create({
    user: user._id,
    tokenHash,
    expiresAt,
  });

  const verificationUrl = getVerificationUrl(rawToken);

  await sendAuthEmail({
    to: recipient,
    subject: `RentMe Osun: Verify House Seeker - ${user.email}`,
    text: `
A House Seeker account requires email verification.

Registered account email: ${user.email}

Open the following link to verify this account:

${verificationUrl}

This link expires in 24 hours and can only be used once.
    `.trim(),
    html: `
      <h2>RentMe Osun - Account Verification</h2>
      <p>A House Seeker account requires email verification.</p>
      <p><strong>Registered account email:</strong> ${user.email}</p>
      <p>
        <a href="${verificationUrl}">
          Verify House Seeker Account
        </a>
      </p>
      <p>This link expires in 24 hours and can only be used once.</p>
    `,
  });
}


export async function verifyEmail(rawToken: string): Promise<void> {
  const tokenHash = hashSecureToken(rawToken);

  const storedToken = await EmailVerificationToken.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        usedAt: new Date(),
      },
    },
    {
      new: true,
    }
  ).select("+tokenHash");

  if (!storedToken) {
    throw new Error("This verification link is invalid or expired.");
  }

  const user = await User.findById(storedToken.user);

  if (!user) {
    throw new Error("This verification link is invalid or expired.");
  }

  user.emailVerifiedAt = new Date();
  await user.save();
}

export async function resendEmailVerification(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || user.emailVerifiedAt) {
    return;
  }

  await sendEmailVerification(user);
}
