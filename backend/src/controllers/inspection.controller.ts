import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import {
  INSPECTION_HISTORY_ACTIONS,
  INTEREST_LEVELS,
} from "../models/inspection.model";
import {
  createInspection,
  getInspection,
  listInspections,
  listMyInspectionsAsSeeker,
  rescheduleInspection,
  updateInspectionDetails,
  updateInspectionStatus,
} from "../services/inspection.service";

const outcomeSchema = z.object({
  clientFeedback: z.string().trim().max(2000).optional(),
  interestLevel: z.enum(INTEREST_LEVELS).optional(),
  wantsToProceed: z.boolean().optional(),
  followUpRequired: z.boolean().optional(),
  followUpAt: z.coerce.date().nullable().optional(),
  notes: z.string().trim().max(3000).optional(),
});

const createSchema = z.object({
  propertyId: z.string().trim().min(1),
  clientId: z.string().trim().optional(),
  enquiryId: z.string().trim().optional(),
  clientName: z.string().trim().min(2).max(100),
  clientPhone: z.string().trim().max(30).optional(),
  clientEmail: z.string().trim().email().max(254).optional(),
  scheduledAt: z.coerce.date(),
  durationMinutes: z.number().int().min(15).max(480).optional(),
  location: z.string().trim().max(300).optional(),
  instructions: z.string().trim().max(2000).optional(),
  internalNotes: z.string().trim().max(3000).optional(),
});

const updateSchema = z.object({
  internalNotes: z.string().trim().max(3000).optional(),
  instructions: z.string().trim().max(2000).optional(),
  location: z.string().trim().max(300).optional(),
  outcome: outcomeSchema.optional(),
});

const statusSchema = z.object({
  action: z.enum(["CONFIRM", "COMPLETE", "CANCEL", "NO_SHOW"]),
  reason: z.string().trim().max(500).optional(),
  outcome: outcomeSchema.optional(),
});

const rescheduleSchema = z.object({
  scheduledAt: z.coerce.date(),
  reason: z.string().trim().min(3).max(500),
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
      INSPECTION_NOT_FOUND: {
        status: 404,
        message: "Inspection not found.",
      },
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
      INVALID_DATE: {
        status: 400,
        message: "Please choose a valid inspection date and time.",
      },
      PAST_DATE: {
        status: 400,
        message: "Inspection cannot be scheduled in the past.",
      },
      SCHEDULE_CONFLICT: {
        status: 409,
        message:
          "This time slot conflicts with another scheduled inspection.",
      },
      INVALID_ACTION: {
        status: 400,
        message: "Unsupported inspection action.",
      },
      INVALID_TRANSITION: {
        status: 409,
        message: "This action is not allowed for the current status.",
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

// GET /api/v1/inspections/mine
export async function mine(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = res.locals.authUser as
      | { id: string; role?: string }
      | undefined;
    if (!authUser) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    // House seekers see inspections scheduled against their own enquiries;
    // agents see the inspections assigned to them.
    const inspections =
      authUser.role === "USER"
        ? await listMyInspectionsAsSeeker(authUser.id)
        : await listInspections(authUser.id);

    res.status(200).json({
      success: true,
      message: "Inspections retrieved successfully.",
      data: { inspections },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/inspections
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

    const inspection = await createInspection(agentId, validation.data);

    res.status(201).json({
      success: true,
      message: "Inspection scheduled successfully.",
      data: { inspection },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// GET /api/v1/inspections/:id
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
      res.status(400).json({ success: false, message: "Invalid inspection ID." });
      return;
    }

    const inspection = await getInspection(agentId, id);

    res.status(200).json({
      success: true,
      message: "Inspection retrieved successfully.",
      data: { inspection },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// PATCH /api/v1/inspections/:id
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
      res.status(400).json({ success: false, message: "Invalid inspection ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const inspection = await updateInspectionDetails(
      agentId,
      id,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Inspection updated successfully.",
      data: { inspection },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// PATCH /api/v1/inspections/:id/status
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
      res.status(400).json({ success: false, message: "Invalid inspection ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const inspection = await updateInspectionStatus(
      agentId,
      id,
      validation.data.action,
      validation.data.reason,
      validation.data.outcome
    );

    res.status(200).json({
      success: true,
      message: "Inspection status updated successfully.",
      data: { inspection },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// POST /api/v1/inspections/:id/reschedule
export async function reschedule(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = rescheduleSchema.safeParse(req.body);

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid inspection ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const inspection = await rescheduleInspection(
      agentId,
      id,
      validation.data.scheduledAt,
      validation.data.reason
    );

    res.status(200).json({
      success: true,
      message: "Inspection rescheduled successfully.",
      data: { inspection },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}
