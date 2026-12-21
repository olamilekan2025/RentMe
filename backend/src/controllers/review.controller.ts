import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import { REVIEW_REPORT_REASONS } from "../models/review.model";
import {
  getReview,
  listReviews,
  reportReview,
  respondToReview,
} from "../services/review.service";

const responseSchema = z.object({
  text: z.string().trim().min(10).max(2000),
});

const reportSchema = z.object({
  reason: z.enum(REVIEW_REPORT_REASONS),
  description: z.string().trim().min(10).max(2000),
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
      REVIEW_NOT_FOUND: { status: 404, message: "Review not found." },
      REVIEW_NOT_RESPONDABLE: {
        status: 400,
        message: "This review cannot be responded to.",
      },
      RESPONSE_TOO_SHORT: {
        status: 400,
        message: "Response must be at least 10 characters.",
      },
      REPORT_EXISTS: {
        status: 409,
        message: "You have already reported this review.",
      },
      DESCRIPTION_TOO_SHORT: {
        status: 400,
        message: "Please provide more detail (at least 10 characters).",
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

// GET /api/v1/reviews/mine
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

    const reviews = await listReviews(agentId);

    res.status(200).json({
      success: true,
      message: "Reviews retrieved successfully.",
      data: { reviews },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/reviews/:id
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
      res.status(400).json({ success: false, message: "Invalid review ID." });
      return;
    }

    const review = await getReview(agentId, id);

    res.status(200).json({
      success: true,
      message: "Review retrieved successfully.",
      data: { review },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// POST /api/v1/reviews/:id/response
export async function respond(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = responseSchema.safeParse(req.body);

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid review ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const review = await respondToReview(agentId, id, validation.data);

    res.status(200).json({
      success: true,
      message: "Response saved successfully.",
      data: { review },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}

// POST /api/v1/reviews/:id/report
export async function report(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const agentId = getAgentId(res);
    const { id } = req.params;
    const validation = reportSchema.safeParse(req.body);

    if (!agentId) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    if (!validId(id)) {
      res.status(400).json({ success: false, message: "Invalid review ID." });
      return;
    }

    if (!validation.success) {
      badRequest(res, zodErrors(validation.error));
      return;
    }

    const review = await reportReview(agentId, id, validation.data);

    res.status(201).json({
      success: true,
      message: "Review reported for moderation.",
      data: { review },
    });
  } catch (error) {
    sendError(error, res, next);
  }
}
