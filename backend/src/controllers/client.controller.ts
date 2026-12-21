import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import {
  CLIENT_INTERACTION_TYPES,
  CLIENT_STATUSES,
} from "../models/client.model";
import {
  addClientInteraction,
  createClient,
  getClient,
  listClients,
  updateClient,
} from "../services/client.service";

const optionalString = (max: number) =>
  z.string().trim().max(max).optional();

const createClientSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: optionalString(30),
  preferredType: optionalString(60),
  preferredLocation: optionalString(100),
  minBudget: z.number().min(0).optional(),
  maxBudget: z.number().min(0).optional(),
  bedrooms: z.number().int().min(0).max(30).optional(),
  requirements: optionalString(2000),
  notes: optionalString(3000),
});

const updateClientSchema = createClientSchema
  .partial()
  .extend({
    status: z.enum(CLIENT_STATUSES).optional(),
    nextFollowUpAt: z.coerce.date().nullable().optional(),
  });

const interactionSchema = z.object({
  type: z.enum(CLIENT_INTERACTION_TYPES),
  note: z.string().trim().min(2).max(2000),
  nextFollowUpAt: z.coerce.date().nullable().optional(),
});

function getAgentId(res: Response): string | undefined {
  return (res.locals.authUser as { id: string } | undefined)?.id;
}

function handleServiceError(
  error: unknown,
  res: Response,
  next: NextFunction
) {
  if (error instanceof Error) {
    if (error.message === "CLIENT_EXISTS") {
      res.status(409).json({
        success: false,
        message:
          "A client with this email already exists in your list.",
      });
      return;
    }
    if (error.message === "CLIENT_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Client not found.",
      });
      return;
    }
  }
  next(error);
}

function invalidId(res: Response): boolean {
  res.status(400).json({
    success: false,
    message: "Invalid client ID.",
  });
  return true;
}

// GET /api/v1/clients/mine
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

    const clients = await listClients(agentId);

    res.status(200).json({
      success: true,
      message: "Clients retrieved successfully.",
      data: { clients },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/clients
export async function create(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const validation = createClientSchema.safeParse(req.body);

    if (!agentId || !validation.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted client information.",
        errors: validation.success
          ? []
          : validation.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
      });
      return;
    }

    if (
      validation.data.minBudget !== undefined &&
      validation.data.maxBudget !== undefined &&
      validation.data.maxBudget < validation.data.minBudget
    ) {
      res.status(400).json({
        success: false,
        message: "Maximum budget cannot be less than minimum budget.",
      });
      return;
    }

    const client = await createClient(agentId, validation.data);

    res.status(201).json({
      success: true,
      message: "Client added successfully.",
      data: { client },
    });
  } catch (error) {
    handleServiceError(error, res, next);
  }
}

// GET /api/v1/clients/:id
export async function getOne(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;

    if (!agentId || typeof id !== "string" || !mongoose.isValidObjectId(id)) {
      if (!agentId) {
        res.status(401).json({ success: false, message: "Authentication required." });
        return;
      }
      invalidId(res);
      return;
    }

    const result = await getClient(agentId, id);

    res.status(200).json({
      success: true,
      message: "Client retrieved successfully.",
      data: result,
    });
  } catch (error) {
    handleServiceError(error, res, next);
  }
}

// PATCH /api/v1/clients/:id
export async function update(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = updateClientSchema.safeParse(req.body);

    if (
      !agentId ||
      typeof id !== "string" ||
      !mongoose.isValidObjectId(id) ||
      !validation.success
    ) {
      if (!agentId) {
        res.status(401).json({ success: false, message: "Authentication required." });
        return;
      }
      if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
        invalidId(res);
        return;
      }
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
        errors: validation.success
          ? []
          : validation.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
      });
      return;
    }

    const client = await updateClient(agentId, id, validation.data);

    res.status(200).json({
      success: true,
      message: "Client updated successfully.",
      data: { client },
    });
  } catch (error) {
    handleServiceError(error, res, next);
  }
}

// POST /api/v1/clients/:id/interactions
export async function addInteraction(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = interactionSchema.safeParse(req.body);

    if (
      !agentId ||
      typeof id !== "string" ||
      !mongoose.isValidObjectId(id) ||
      !validation.success
    ) {
      if (!agentId) {
        res.status(401).json({ success: false, message: "Authentication required." });
        return;
      }
      if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
        invalidId(res);
        return;
      }
      res.status(400).json({
        success: false,
        message: "Please provide a valid interaction.",
        errors: validation.success
          ? []
          : validation.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
      });
      return;
    }

    const client = await addClientInteraction(
      agentId,
      id,
      validation.data
    );

    res.status(201).json({
      success: true,
      message: "Interaction recorded successfully.",
      data: { client },
    });
  } catch (error) {
    handleServiceError(error, res, next);
  }
}
