import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import Property from "../models/property.model";
import { USER_ROLES } from "../models/user.model";
import User from "../models/user.model";

const userListQuerySchema = z.object({
  role: z.enum(USER_ROLES as unknown as [string, ...string[]]).optional(),
  status: z
    .enum(["ACTIVE", "PENDING", "UNDER_REVIEW", "REJECTED", "SUSPENDED"])
    .optional(),
  search: z.string().trim().max(120).optional(),
});

const propertyListQuerySchema = z.object({
  status: z.enum(["AVAILABLE", "RENTED"]).optional(),
  verificationStatus: z
    .enum([
      "NOT_SUBMITTED",
      "PENDING",
      "UNDER_REVIEW",
      "VERIFIED",
      "REJECTED",
      "SUSPENDED",
    ])
    .optional(),
  search: z.string().trim().max(120).optional(),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/v1/admin/users
export async function listUsers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = userListQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted filters.",
      });
      return;
    }

    const filter: Record<string, unknown> = {};
    if (query.data.role) filter.role = query.data.role;
    if (query.data.status) filter.status = query.data.status;
    if (query.data.search) {
      const term = escapeRegex(query.data.search);
      filter.$or = [
        { fullName: { $regex: term, $options: "i" } },
        { email: { $regex: term, $options: "i" } },
      ];
    }

    const users = await User.find(filter)
      .select(
        "fullName email phone role status emailVerifiedAt lastLoginAt createdAt publicSlug"
      )
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();

    const mapped = users.map((user) => {
      const { _id, ...rest } = user as unknown as Record<string, unknown> & {
        _id: unknown;
      };
      return { id: String(_id), ...rest };
    });

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully.",
      data: { users: mapped },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/admin/properties
export async function listProperties(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = propertyListQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted filters.",
      });
      return;
    }

    const filter: Record<string, unknown> = {};
    if (query.data.status) filter.status = query.data.status;
    if (query.data.verificationStatus) {
      filter.verificationStatus = query.data.verificationStatus;
    }
    if (query.data.search) {
      const term = escapeRegex(query.data.search);
      filter.$or = [
        { title: { $regex: term, $options: "i" } },
        { address: { $regex: term, $options: "i" } },
      ];
    }

    const properties = await Property.find(filter)
      .populate("owner", "fullName email role")
      .select(
        "slug title town address price bedrooms bathrooms type rentPeriod status verificationStatus isSample isFeatured images createdAt owner"
      )
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();

    const mapped = properties.map((property) => {
      const { _id, owner, ...rest } = property as unknown as Record<
        string,
        unknown
      > & {
        _id: unknown;
        owner?: { _id?: unknown } | null;
      };
      return {
        id: String(_id),
        ...rest,
        owner: owner
          ? {
              id: String(owner._id),
              fullName: (owner as { fullName?: string }).fullName,
              email: (owner as { email?: string }).email,
              role: (owner as { role?: string }).role,
            }
          : null,
      };
    });

    res.status(200).json({
      success: true,
      message: "Properties retrieved successfully.",
      data: { properties: mapped },
    });
  } catch (error) {
    next(error);
  }
}
