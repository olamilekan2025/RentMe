
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "crypto";
import { UserRole } from "../models/user.model";

// Access tokens expire after 15 minutes.
export const ACCESS_TOKEN_EXPIRES_IN = "15m";

// Refresh tokens expire after 7 days.
export const REFRESH_TOKEN_TTL_MS =
  7 * 24 * 60 * 60 * 1000;

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

function getAccessTokenSecret(): string {
  const secret = process.env.ACCESS_TOKEN_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "ACCESS_TOKEN_SECRET must be configured with at least 32 characters."
    );
  }

  return secret;
}

// Generate a signed JWT access token.
export function createAccessToken(
  userId: string,
  role: UserRole
): string {
  const payload: AccessTokenPayload = {
    sub: userId,
    role,
  };

  return jwt.sign(payload, getAccessTokenSecret(), {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    issuer: "rentme-osun-api",
    audience: "rentme-osun-client",
  });
}

// Generate a cryptographically secure refresh token.
// Refresh tokens are opaque random strings, not JWTs.
export function createRefreshToken(): string {
  return randomBytes(64).toString("hex");
}

// Hash refresh tokens before storing them in MongoDB.
export function hashRefreshToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function createSecureToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSecureToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export const PASSWORD_RESET_TOKEN_TTL_MS =
  60 * 60 * 1000;

export const EMAIL_VERIFICATION_TOKEN_TTL_MS =
  24 * 60 * 60 * 1000;
