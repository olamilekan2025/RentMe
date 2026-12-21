import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import User from "../models/user.model";
import type { AccountStatus, UserRole } from "../models/user.model";

interface AuthOptions {
  // When true, PENDING/UNDER_REVIEW landlord/agent accounts may authenticate so they
  // can submit verification documents and check application status.
  // All other non-active statuses remain blocked.
  allowPendingApplicants?: boolean;
}

function isAllowedStatus(
  status: AccountStatus,
  role: UserRole,
  allowPendingApplicants: boolean
): boolean {
  if (status === "ACTIVE") {
    return true;
  }

  if (
    allowPendingApplicants &&
    (status === "PENDING" || status === "UNDER_REVIEW") &&
    (role === "LANDLORD" || role === "AGENT")
  ) {
    return true;
  }

  return false;
}

function createAuthenticate(options: AuthOptions) {
  return async function authenticateMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const accessToken = authorization.substring(7);
    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret || secret.length < 32) {
      next(new Error("Access token configuration is invalid."));
      return;
    }

    let decoded: jwt.JwtPayload;

    try {
      const verified = jwt.verify(accessToken, secret, {
        issuer: "rentme-osun-api",
        audience: "rentme-osun-client",
      });

      if (
        typeof verified === "string" ||
        typeof verified.sub !== "string"
      ) {
        res.status(401).json({
          success: false,
          message: "Invalid access token.",
        });
        return;
      }

      decoded = verified;
    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.TokenExpiredError
      ) {
        res.status(401).json({
          success: false,
          message: "Your access token is invalid or expired.",
        });
        return;
      }

      next(error);
      return;
    }

    try {
      // Always load the current account from MongoDB.
      // Never rely only on the role contained in the JWT.
      const user = await User.findById(decoded.sub);

      if (
        !user ||
        !isAllowedStatus(
          user.status,
          user.role,
          options.allowPendingApplicants === true
        )
      ) {
        res.status(403).json({
          success: false,
          message: "Your account is not available.",
        });
        return;
      }

      res.locals.authUser = {
        id: user._id.toString(),
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}

// Strict authentication: ACTIVE accounts only.
export const authenticate = createAuthenticate({});

// Applicant authentication: ACTIVE accounts, plus PENDING/UNDER_REVIEW
// landlords/agents so they can submit verification documents and track
// their application.
export const authenticateApplicant = createAuthenticate({
  allowPendingApplicants: true,
});
