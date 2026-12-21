import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

import {
  getMyCommission,
  listMyCommissions,
} from "../services/commission.service";

function getAgentId(res: Response): string | undefined {
  return (res.locals.authUser as { id: string } | undefined)?.id;
}

function validId(id: unknown): id is string {
  return typeof id === "string" && mongoose.isValidObjectId(id);
}

// GET /api/v1/commissions/mine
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

    const commissions = await listMyCommissions(agentId);

    res.status(200).json({
      success: true,
      message: "Commissions retrieved successfully.",
      data: { commissions },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/commissions/mine/:id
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
      res.status(400).json({ success: false, message: "Invalid commission ID." });
      return;
    }

    const commission = await getMyCommission(agentId, id);

    res.status(200).json({
      success: true,
      message: "Commission retrieved successfully.",
      data: { commission },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "COMMISSION_NOT_FOUND") {
      res.status(404).json({ success: false, message: "Commission not found." });
      return;
    }
    next(error);
  }
}
