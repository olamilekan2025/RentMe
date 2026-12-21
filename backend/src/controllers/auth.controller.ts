
import { Request, Response } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";

import User from "../models/user.model";
import RefreshToken from "../models/refresh-token.model";
import { hashRefreshToken } from "../utils/token";
import { revokeAllUserSessions } from "../services/auth.service";

import {
  registerUser,
  loginUser,
  refreshSession,
  logoutUser,
} from "../services/auth.service";

import {
  submitAgentApplication,
  submitLandlordApplication,
} from "../services/application.service";

import {
  requestPasswordReset,
  resetPassword,
} from "../services/password-reset.service";

import {
  resendEmailVerification,
  verifyEmail,
} from "../services/email-verification.service";

import {
  passwordSchema,
  phoneSchema,
} from "../utils/validation";

const REFRESH_COOKIE_NAME = "rentme_refresh_token";

const REFRESH_COOKIE_PATH = "/api/v1/auth";

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: REFRESH_COOKIE_PATH,
};

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: phoneSchema.optional(),
  password: passwordSchema,
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

const declarationsSchema = z.object({
  items: z.array(z.string().trim().min(3).max(300)).min(1).max(20),
  policyVersion: z.string().trim().min(1).max(20),
});

const landlordApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: phoneSchema.optional(),
  password: passwordSchema,
  residentialAddress: z.string().trim().max(300).optional(),
  lga: z.string().trim().max(100).optional(),
  propertyOwnership: z.string().trim().min(3).max(100),
  ownershipType: z
    .enum(["OWNER", "PROPERTY_MANAGER", "COMPANY_REPRESENTATIVE", "OTHER"])
    .optional(),
  state: z.string().trim().min(2).max(100),
  town: z.string().trim().min(2).max(100),
  idType: z.string().trim().max(50).optional(),
  ownerFullName: z.string().trim().max(100).optional(),
  ownerContact: z.string().trim().max(100).optional(),
  companyName: z.string().trim().max(150).optional(),
  companyRegistration: z.string().trim().max(150).optional(),
  position: z.string().trim().max(100).optional(),
  otherExplanation: z.string().trim().max(1000).optional(),
  initialProperty: z
    .object({
      title: z.string().trim().min(5).max(150),
      address: z.string().trim().min(5).max(300),
      town: z.string().trim().min(2).max(100),
      lga: z.string().trim().max(100).optional(),
      type: z.string().trim().max(50).optional(),
      bedrooms: z.number().int().min(0).max(30).optional(),
      bathrooms: z.number().int().min(0).max(30).optional(),
      declarationAccepted: z.literal(true),
    })
    .optional(),
  declarations: declarationsSchema.optional(),
});

const agentApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: phoneSchema.optional(),
  password: passwordSchema,
  residentialAddress: z.string().trim().max(300).optional(),
  lga: z.string().trim().max(100).optional(),
  agencyName: z.string().trim().max(150).optional(),
  businessAddress: z.string().trim().max(300).optional(),
  businessPhone: phoneSchema.optional(),
  businessEmail: z.string().trim().email().max(254).optional(),
  agencyRegistration: z.string().trim().max(150).optional(),
  professionalAssociation: z.string().trim().max(150).optional(),
  operatingLocation: z.string().trim().min(2).max(150),
  yearsOfExperience: z.number().int().min(0).max(80),
  specialization: z.string().trim().min(3).max(100),
  languages: z.array(z.string().trim().min(2).max(50)).min(1).max(10),
  biography: z.string().trim().min(30).max(3000),
  idType: z.string().trim().max(50).optional(),
  declarations: declarationsSchema.optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(20).max(200),
  password: passwordSchema,
});

const verifyEmailSchema = z.object({
  token: z.string().trim().min(20).max(200),
});

const resendVerificationSchema = z.object({
  email: z.string().trim().email().max(254),
});

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: phoneSchema.optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: passwordSchema,
});

const notificationPreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  accountUpdates: z.boolean().optional(),
  verificationUpdates: z.boolean().optional(),
  securityAlerts: z.boolean().optional(),
});

function getRequestMetadata(req: Request) {
  return {
    userAgent: req.get("user-agent") || undefined,
    ipAddress: req.ip,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function sendValidationError(
  res: Response,
  issues: Array<{ path: PropertyKey[]; message: string }>
) {
  return res.status(400).json({
    success: false,
    message: "Please check the submitted information.",
    errors: issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
}

// POST /api/v1/auth/register
export async function register(
  req: Request,
  res: Response
): Promise<void> {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    const result = await registerUser(
      validation.data,
      getRequestMetadata(req)
    );

    const { refreshToken, ...safeResult } = result;

    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      {
        ...refreshCookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      }
    );

    res.status(201).json({
      success: true,
      message: "Your account has been created successfully.",
      data: safeResult,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create your account. Please try again.",
    });
  }
}

// POST /api/v1/auth/register/landlord
export async function registerLandlord(
  req: Request,
  res: Response
): Promise<void> {
  const validation = landlordApplicationSchema.safeParse(req.body);

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    const application = await submitLandlordApplication(validation.data);

    res.status(201).json({
      success: true,
      message:
        "Your landlord application has been submitted and is pending review.",
      data: { application },
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    if (error instanceof Error && error.message === "An account with this email already exists.") {
      res.status(409).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Landlord application error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your landlord application. Please try again.",
    });
  }
}

// POST /api/v1/auth/register/agent
export async function registerAgent(
  req: Request,
  res: Response
): Promise<void> {
  const validation = agentApplicationSchema.safeParse(req.body);

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    const application = await submitAgentApplication(validation.data);

    res.status(201).json({
      success: true,
      message:
        "Your agent application has been submitted and is pending review.",
      data: { application },
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    if (error instanceof Error && error.message === "An account with this email already exists.") {
      res.status(409).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Agent application error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your agent application. Please try again.",
    });
  }
}

// POST /api/v1/auth/forgot-password
export async function forgotPassword(
  req: Request,
  res: Response
): Promise<void> {
  const validation = forgotPasswordSchema.safeParse(req.body);

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    await requestPasswordReset(validation.data.email);

    res.status(200).json({
      success: true,
      message:
        "If an account exists for this email, a password reset link will be sent.",
    });
  } catch (error) {
    console.error("Password reset request error:", error);

    res.status(500).json({
      success: false,
      message:
        "Unable to process your password reset request. Please try again.",
    });
  }
}

// POST /api/v1/auth/reset-password
export async function resetPasswordHandler(
  req: Request,
  res: Response
): Promise<void> {
  const validation = resetPasswordSchema.safeParse(req.body);

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    await resetPassword(validation.data.token, validation.data.password);

    res.status(200).json({
      success: true,
      message:
        "Your password has been reset successfully. Please sign in again.",
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Password reset error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to reset your password. Please try again.",
    });
  }
}

// POST /api/v1/auth/verify-email
export async function verifyEmailHandler(
  req: Request,
  res: Response
): Promise<void> {
  const tokenFromQuery = typeof req.query.token === "string" ? req.query.token : undefined;
  const tokenFromBody = typeof req.body?.token === "string" ? req.body.token : undefined;
  const validation = verifyEmailSchema.safeParse({
    token: tokenFromBody || tokenFromQuery,
  });

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    await verifyEmail(validation.data.token);

    res.status(200).json({
      success: true,
      message: "Your email has been verified successfully.",
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Email verification error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify your email. Please try again.",
    });
  }
}

// POST /api/v1/auth/resend-verification
export async function resendVerification(
  req: Request,
  res: Response
): Promise<void> {
  const validation = resendVerificationSchema.safeParse(req.body);

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    await resendEmailVerification(validation.data.email);

    res.status(200).json({
      success: true,
      message:
        "If this account requires verification, a new verification link will be sent.",
    });
  } catch (error) {
    console.error("Resend verification error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to resend the verification email. Please try again.",
    });
  }
}

// POST /api/v1/auth/login
export async function login(
  req: Request,
  res: Response
): Promise<void> {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    sendValidationError(res, validation.error.issues);
    return;
  }

  try {
    const result = await loginUser(
      validation.data,
      getRequestMetadata(req)
    );

    const { refreshToken, ...safeResult } = result;

    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      {
        ...refreshCookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      }
    );

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: safeResult,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Invalid email or password.") {
        res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
        return;
      }

      if (
        error.message.includes("account application is pending review") ||
        error.message.includes("account application was not approved") ||
        error.message.includes("account has been suspended")
      ) {
        res.status(403).json({
          success: false,
          message: error.message,
        });
        return;
      }
    }

    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to sign in. Please try again.",
    });
  }
}

// POST /api/v1/auth/refresh
export async function refresh(
  req: Request,
  res: Response
): Promise<void> {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (!rawRefreshToken || typeof rawRefreshToken !== "string") {
    res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again.",
    });
    return;
  }

  try {
    const result = await refreshSession(
      rawRefreshToken,
      getRequestMetadata(req)
    );

    const { refreshToken, ...safeResult } = result;

    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      {
        ...refreshCookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      }
    );

    res.status(200).json({
      success: true,
      message: "Session refreshed successfully.",
      data: safeResult,
    });
  } catch (error) {
    res.clearCookie(
      REFRESH_COOKIE_NAME,
      refreshCookieOptions
    );

    if (error instanceof Error) {
      console.error("Refresh error:", error.message);
    }

    res.status(401).json({
      success: false,
      message: "Your session is invalid or expired. Please log in again.",
    });
  }
}
export async function logout(
  req: Request,
  res: Response
): Promise<void> {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  let logoutFailed = false;

  try {
    await logoutUser(rawRefreshToken);
  } catch (error) {
    logoutFailed = true;
    console.error("Logout error:", error);
  }

  // Always clear the browser cookie, even if database revocation fails.
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
  });

  if (logoutFailed) {
    res.status(500).json({
      success: false,
      message: "Could not fully revoke your session. Please log in again.",
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
}


const PUBLIC_USER_SELECT =
  "fullName email phone role status emailVerifiedAt lastLoginAt publicSlug application createdAt updatedAt";

// GET /api/v1/auth/me
export async function getCurrentUser(
  _req: Request,
  res: Response
): Promise<void> {
  const authUser = res.locals.authUser;

  if (!authUser) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  try {
    const user = await User.findById(authUser.id).select(PUBLIC_USER_SELECT);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User profile retrieved successfully.",
      data: { user },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to load your profile. Please try again.",
    });
  }
}

// PATCH /api/v1/auth/me
export async function updateMe(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const validation = updateProfileSchema.safeParse(req.body);

    if (!authUser || !validation.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    const update: Record<string, unknown> = {};
    if (validation.data.fullName !== undefined) {
      update.fullName = validation.data.fullName;
    }
    if (validation.data.phone !== undefined) {
      update.phone = validation.data.phone?.trim() || undefined;
    }

    if (Object.keys(update).length === 0) {
      res.status(400).json({
        success: false,
        message: "No profile fields provided.",
      });
      return;
    }

    const user = await User.findByIdAndUpdate(authUser.id, update, {
      new: true,
      runValidators: true,
    }).select(PUBLIC_USER_SELECT);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: { user },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update your profile. Please try again.",
    });
  }
}

// POST /api/v1/auth/change-password
export async function changePassword(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const validation = changePasswordSchema.safeParse(req.body);

    if (!authUser || !validation.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    const { currentPassword, newPassword } = validation.data;

    const user = await User.findById(authUser.id).select("+passwordHash");
    if (!user) {
      res.status(404).json({ success: false, message: "User not found." });
      return;
    }

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      res.status(400).json({
        success: false,
        message: "Your current password is incorrect.",
      });
      return;
    }

    if (currentPassword === newPassword) {
      res.status(400).json({
        success: false,
        message: "New password must be different from your current password.",
      });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    // Revoke every session — the user signs in again with the new password.
    await revokeAllUserSessions(authUser.id);

    res.status(200).json({
      success: true,
      message: "Password changed successfully. Please sign in again.",
      data: { requiresRelogin: true },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to change your password. Please try again.",
    });
  }
}

const NOTIFICATION_PREF_DEFAULTS = {
  emailEnabled: true,
  accountUpdates: true,
  verificationUpdates: true,
  securityAlerts: true,
};

// GET /api/v1/auth/notification-preferences
export async function getNotificationPreferences(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    if (!authUser) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const user = await User.findById(authUser.id).select(
      "notificationPreferences"
    );

    res.status(200).json({
      success: true,
      message: "Notification preferences retrieved.",
      data: {
        preferences: {
          ...NOTIFICATION_PREF_DEFAULTS,
          ...(user?.notificationPreferences ?? {}),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load notification preferences.",
    });
  }
}

// PATCH /api/v1/auth/notification-preferences
export async function updateNotificationPreferences(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const validation = notificationPreferencesSchema.safeParse(req.body);

    if (!authUser || !validation.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    const update: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(validation.data)) {
      if (typeof value === "boolean") {
        update[`notificationPreferences.${key}`] = value;
      }
    }

    const user = await User.findByIdAndUpdate(authUser.id, update, {
      new: true,
    }).select("notificationPreferences");

    res.status(200).json({
      success: true,
      message: "Notification preferences saved.",
      data: {
        preferences: {
          ...NOTIFICATION_PREF_DEFAULTS,
          ...(user?.notificationPreferences ?? {}),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to save notification preferences.",
    });
  }
}

// GET /api/v1/auth/sessions
export async function listSessions(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    if (!authUser) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;
    const currentHash = rawRefreshToken
      ? hashRefreshToken(rawRefreshToken)
      : null;

    const tokens = await RefreshToken.find({
      user: authUser.id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .select("+tokenHash userAgent ipAddress createdAt expiresAt")
      .sort({ createdAt: -1 });

    const sessions = tokens.map((token) => ({
      id: token._id.toString(),
      userAgent: token.userAgent,
      ipAddress: token.ipAddress,
      createdAt: token.createdAt,
      expiresAt: token.expiresAt,
      isCurrent: currentHash !== null && token.tokenHash === currentHash,
    }));

    res.status(200).json({
      success: true,
      message: "Sessions retrieved.",
      data: { sessions },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load your sessions.",
    });
  }
}

// DELETE /api/v1/auth/sessions/:id
export async function revokeSession(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    if (!authUser) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const { id } = req.params;
    const result = await RefreshToken.updateOne(
      { _id: id, user: authUser.id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Session not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Session revoked.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to revoke this session.",
    });
  }
}

// POST /api/v1/auth/sessions/revoke-others
export async function revokeOtherSessions(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    if (!authUser) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;
    const currentHash = rawRefreshToken
      ? hashRefreshToken(rawRefreshToken)
      : null;

    const filter: Record<string, unknown> = {
      user: authUser.id,
      revokedAt: null,
    };

    if (currentHash) {
      // Keep the session backing this request alive.
      const current = await RefreshToken.findOne({
        tokenHash: currentHash,
        user: authUser.id,
      }).select("_id");
      if (current) {
        filter._id = { $ne: current._id };
      }
    }

    const result = await RefreshToken.updateMany(filter, {
      $set: { revokedAt: new Date() },
    });

    res.status(200).json({
      success: true,
      message: "Other sessions revoked.",
      data: { revokedCount: result.modifiedCount },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to revoke other sessions.",
    });
  }
}

