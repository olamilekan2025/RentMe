import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import {
  DEAL_TYPES,
  DEAL_STATUSES,
  PAYMENT_PERIODS,
} from "../models/deal.model";
import {
  addNegotiation,
  createDeal,
  getDeal,
  listDeals,
  updateDeal,
  updateDealStatus,
} from "../services/deal.service";

const createSchema = z.object({
  propertyId: z.string().trim().min(1),
  clientId: z.string().trim().optional(),
  enquiryId: z.string().trim().optional(),
  inspectionId: z.string().trim().optional(),
  clientName: z.string().trim().min(2).max(100).optional(),
  clientPhone: z.string().trim().max(30).optional(),
  clientEmail: z.string().trim().email().max(254).optional(),
  dealType: z.enum(DEAL_TYPES),
  agreedRent: z.number().min(0).max(100_000_000).optional(),
  paymentPeriod: z.enum(PAYMENT_PERIODS).optional(),
  proposedStartDate: z.coerce.date().optional(),
  expectedCompletionDate: z.coerce.date().optional(),
  terms: z.string().trim().max(3000).optional(),
  internalNotes: z.string().trim().max(3000).optional(),
});

const updateSchema = z.object({
  agreedRent: z.number().min(0).max(100_000_000).nullable().optional(),
  paymentPeriod: z.enum(PAYMENT_PERIODS).nullable().optional(),
  proposedStartDate: z.coerce.date().nullable().optional(),
  expectedCompletionDate: z.coerce.date().nullable().optional(),
  terms: z.string().trim().max(3000).optional(),
  internalNotes: z.string().trim().max(3000).optional(),
});

const statusSchema = z.object({
  status: z.enum(DEAL_STATUSES),
  reason: z.string().trim().max(500).optional(),
});

const negotiationSchema = z.object({
  proposedPrice: z.number().min(0).max(100_000_000).optional(),
  counterOffer: z.number().min(0).max(100_000_000).optional(),
  landlordResponse: z.string().trim().max(2000).optional(),
  agreedPrice: z.number().min(0).max(100_000_000).optional(),
  notes: z.string().trim().max(3000).optional(),
  date: z.coerce.date().optional(),
});

function getAgentId(res: Response): string | undefined {
  return (res.locals.authUser as { id: string } | undefined)?.id;
}

function sendError(
  error: unknown,
  res: Response,
  next: NextFunction
) {
  if (error instanceof Error) {
    const map: Record<string, { status: number; message: string }> = {
      DEAL_NOT_FOUND: { status: 404, message: "Deal not found." },
      PROPERTY_NOT_FOUND: {
        status: 400,
        message: "Select one of your own property listings.",
      },
      CLIENT_NOT_FOUND: {
        status: 400,
        message: "Selected client not found.",
      },
      ENQUIRY_NOT_FOUND: {
        status: 400,
        message: "Selected enquiry not found.",
      },
      INSPECTION_NOT_FOUND: {
        status: 400,
        message: "Selected inspection not found.",
      },
      CLIENT_NAME_REQUIRED: {
        status: 400,
        message: "Client name is required.",
      },
      DEAL_EXISTS: {
        status: 409,
        message:
          "An active deal already exists for this client and property.",
      },
      DEAL_CLOSED: {
        status: 400,
        message: "This deal is closed and can no longer be modified.",
      },
      INVALID_TRANSITION: {
        status: 409,
        message: "This status change is not allowed for the current deal.",
      },
      COMPLETION_NOT_ALLOWED: {
        status: 400,
        message:
          "Deals can only be marked completed through the verified payment flow, which is not yet available.",
      },
      EMPTY_NEGOTIATION: {
        status: 400,
        message: "Add at least one negotiation detail.",
      },
      REFERENCE_GENERATION_FAILED: {
        status: 500,
        message: "Could not generate a deal reference. Please retry.",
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

// GET /api/v1/deals/mine
export async function mine(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const deals = await listDeals(agentId);

    res.status(200).json({
      success: true,
      message: "Deals retrieved successfully.",
      data: { deals },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/deals
export async function create(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const validation = createSchema.safeParse(req.body);

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const deal = await createDeal(agentId, validation.data);

    res.status(201).json({
      success: true,
      message: "Deal created successfully.",
      data: { deal },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// GET /api/v1/deals/:id
export async function getOne(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid deal ID." });
      return;
    }

    const deal = await getDeal(agentId, id);

    res.status(200).json({
      success: true,
      message: "Deal retrieved successfully.",
      data: { deal },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// PATCH /api/v1/deals/:id
export async function update(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = updateSchema.safeParse(req.body);

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid deal ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const deal = await updateDeal(agentId, id, validation.data);

    res.status(200).json({
      success: true,
      message: "Deal updated successfully.",
      data: { deal },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// PATCH /api/v1/deals/:id/status
export async function updateStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = statusSchema.safeParse(req.body);

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid deal ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const deal = await updateDealStatus(
      agentId,
      id,
      validation.data.status,
      validation.data.reason
    );

    res.status(200).json({
      success: true,
      message: "Deal status updated successfully.",
      data: { deal },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// POST /api/v1/deals/:id/negotiations
export async function addNegotiationEntry(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = negotiationSchema.safeParse(req.body);

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid deal ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const deal = await addNegotiation(agentId, id, validation.data);

    res.status(201).json({
      success: true,
      message: "Negotiation recorded successfully.",
      data: { deal },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}
