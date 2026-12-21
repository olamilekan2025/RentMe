import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import {
  COMMISSION_ARRANGEMENT_TYPES,
  COMMISSION_STATUSES,
} from "../models/commission.model";
import {
  adminCreateCommission,
  adminListCommissions,
  adminUpdateCommissionStatus,
  getAdminCommission,
} from "../services/commission.service";

const createSchema = z.object({
  dealId: z.string().trim().min(1),
  arrangementType: z.enum(COMMISSION_ARRANGEMENT_TYPES),
  percentage: z.number().min(0).max(100).optional(),
  fixedAmount: z.number().min(0).max(100_000_000).optional(),
  amount: z.number().min(0).max(100_000_000).optional(),
  arrangementDescription: z.string().trim().max(500).optional(),
  reason: z.string().trim().max(500).optional(),
});

const statusSchema = z.object({
  status: z.enum(COMMISSION_STATUSES),
  reason: z.string().trim().max(500).optional(),
  payment: z
    .object({
      method: z.string().trim().max(100).optional(),
      reference: z.string().trim().max(100).optional(),
      transactionReference: z.string().trim().max(100).optional(),
      paidAt: z.coerce.date().optional(),
      notes: z.string().trim().max(1000).optional(),
    })
    .optional(),
});

function getAdminId(res: Response): string | undefined {
  return (res.locals.authUser as { id: string } | undefined)?.id;
}

function sendError(error: unknown, res: Response, next: NextFunction) {
  if (error instanceof Error) {
    const map: Record<string, { status: number; message: string }> = {
      COMMISSION_NOT_FOUND: { status: 404, message: "Commission not found." },
      DEAL_NOT_FOUND: { status: 404, message: "Deal not found." },
      COMMISSION_EXISTS: {
        status: 409,
        message: "A commission already exists for this deal.",
      },
      INVALID_PERCENTAGE: {
        status: 400,
        message: "Percentage must be between 0 and 100.",
      },
      INVALID_FIXED_AMOUNT: {
        status: 400,
        message: "Fixed amount must be zero or greater.",
      },
      INVALID_AMOUNT: {
        status: 400,
        message: "Commission amount must be zero or greater.",
      },
      NO_BASIS_AMOUNT: {
        status: 400,
        message:
          "The deal has no agreed rent or property price to calculate a percentage commission from.",
      },
      DESCRIPTION_REQUIRED: {
        status: 400,
        message: "A description is required for custom arrangements.",
      },
      INVALID_TRANSITION: {
        status: 409,
        message: "That status change is not allowed for this commission.",
      },
      PAYMENT_REFERENCE_REQUIRED: {
        status: 400,
        message:
          "A payment or transaction reference is required to mark a commission as paid.",
      },
      REFERENCE_GENERATION_FAILED: {
        status: 500,
        message: "Could not generate a commission reference. Please retry.",
      },
    };

    const mapped = map[error.message];
    if (mapped) {
      res.status(mapped.status).json({
        success: false,
        message: mapped.message,
      });
      return;
    }
  }

  next(error);
}

function badRequest(
  res: Response,
  errors: { field: string; message: string }[]
) {
  res.status(400).json({
    success: false,
    message: "Please check the submitted information.",
    errors,
  });
}

function zodErrors(error: z.ZodError) {
  return error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}

function validId(id: unknown): id is string {
  return typeof id === "string" && mongoose.isValidObjectId(id);
}

// GET /api/v1/admin/commissions
export async function listCommissions(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = req.query.status as string | undefined;
    const agentId = req.query.agentId as string | undefined;

    const commissions = await adminListCommissions({
      status:
        status && (COMMISSION_STATUSES as readonly string[]).includes(status)
          ? (status as (typeof COMMISSION_STATUSES)[number])
          : undefined,
      agentId: agentId && validId(agentId) ? agentId : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Commissions retrieved successfully.",
      data: { commissions },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/admin/commissions
export async function createCommission(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminId = getAdminId(res);
    const validation = createSchema.safeParse(req.body);

    if (!adminId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const commission = await adminCreateCommission(adminId, validation.data);

    res.status(201).json({
      success: true,
      message: "Commission assigned successfully.",
      data: { commission },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// GET /api/v1/admin/commissions/:id
export async function getCommission(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid commission ID." });
      return;
    }

    const commission = await getAdminCommission(id);

    res.status(200).json({
      success: true,
      message: "Commission retrieved successfully.",
      data: { commission },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// PATCH /api/v1/admin/commissions/:id/status
export async function updateCommissionStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminId = getAdminId(res);
    const { id } = req.params;
    const validation = statusSchema.safeParse(req.body);

    if (!adminId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid commission ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const commission = await adminUpdateCommissionStatus(
      adminId,
      id,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Commission status updated successfully.",
      data: { commission },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}
