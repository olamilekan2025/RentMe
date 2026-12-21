
import bcrypt from "bcryptjs";

import User, { UserDocument } from "../models/user.model";
import RefreshToken from "../models/refresh-token.model";

import {
  createAccessToken,
  createRefreshToken,
  hashRefreshToken,
  REFRESH_TOKEN_TTL_MS,
} from "../utils/token";

import { sendEmailVerification } from "./email-verification.service";

interface RequestMetadata {
  userAgent?: string;
  ipAddress?: string;
}

interface RegisterUserInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone?: string;
    role: string;
    status: string;
  };
  accessToken: string;
  refreshToken: string;
}

function getPublicUser(user: UserDocument): AuthResult["user"] {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
  };
}

async function createSession(
  user: UserDocument,
  metadata: RequestMetadata
): Promise<AuthResult> {
  const accessToken = createAccessToken(
    user._id.toString(),
    user.role
  );

  const refreshToken = createRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);

  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await RefreshToken.create({
    user: user._id,
    tokenHash,
    expiresAt,
    userAgent: metadata.userAgent,
    ipAddress: metadata.ipAddress,
  });

  return {
    user: getPublicUser(user),
    accessToken,
    refreshToken,
  };
}

// Register a normal property-seeker account.
// Users cannot choose their own privileged role.
export async function registerUser(
  input: RegisterUserInput,
  metadata: RequestMetadata
): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await User.create({
    fullName: input.fullName.trim(),
    email,
    phone: input.phone?.trim(),
    passwordHash,
    role: "USER",
    status: "ACTIVE",
  });

  try {
    await sendEmailVerification(user);
  } catch (error) {
    console.error("Email verification delivery failed:", error);
  }

  return createSession(user, metadata);
}

// Authenticate an existing account.
export async function loginUser(
  input: LoginInput,
  metadata: RequestMetadata
): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();

  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new Error("Invalid email or password.");
  }

  if (user.status === "PENDING") {
    throw new Error("Your account application is pending review.");
  }

  if (user.status === "UNDER_REVIEW") {
    throw new Error("Your account application is under review.");
  }

  if (user.status === "REJECTED") {
    throw new Error("Your account application was not approved.");
  }

  if (user.status === "SUSPENDED") {
    throw new Error("Your account has been suspended. Please contact support.");
  }

  user.lastLoginAt = new Date();
  await user.save();

  return createSession(user, metadata);
}

// Exchange a valid refresh token for a new token pair.
export async function refreshSession(
  rawRefreshToken: string,
  metadata: RequestMetadata
): Promise<AuthResult> {
  const tokenHash = hashRefreshToken(rawRefreshToken);

  const storedToken = await RefreshToken.findOne({
    tokenHash,
  }).select("+tokenHash");

  if (!storedToken) {
    throw new Error("Invalid refresh token.");
  }

  // Detect reuse of a token that has already been rotated.
  if (storedToken.revokedAt) {
    await RefreshToken.updateMany(
      {
        user: storedToken.user,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      }
    );

    throw new Error(
      "Refresh token reuse detected. Please log in again."
    );
  }

  if (storedToken.expiresAt.getTime() <= Date.now()) {
    storedToken.revokedAt = new Date();
    await storedToken.save();

    throw new Error("Refresh token has expired. Please log in again.");
  }

  const user = await User.findById(storedToken.user);

  if (!user || user.status !== "ACTIVE") {
    await RefreshToken.updateMany(
      {
        user: storedToken.user,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      }
    );

    throw new Error("Your account is not available.");
  }

  // Atomically consume the old token so it cannot be used twice.
  const consumedToken = await RefreshToken.findOneAndUpdate(
    {
      _id: storedToken._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: { revokedAt: new Date() },
    },
    {
      new: true,
    }
  );

  if (!consumedToken) {
    throw new Error(
      "This refresh token has already been used. Please log in again."
    );
  }

  const newSession = await createSession(user, metadata);

  await RefreshToken.updateOne(
    { _id: storedToken._id },
    {
      $set: {
        replacedByTokenHash: hashRefreshToken(
          newSession.refreshToken
        ),
      },
    }
  );

  return newSession;
}

// Revoke the current refresh session during logout.
export async function logoutUser(
  rawRefreshToken?: string
): Promise<void> {
  if (!rawRefreshToken) {
    return;
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);

  await RefreshToken.updateOne(
    {
      tokenHash,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    }
  );
}

// Revoke all refresh sessions belonging to an account.
export async function revokeAllUserSessions(
  userId: string
): Promise<void> {
  await RefreshToken.updateMany(
    {
      user: userId,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    }
  );
}
