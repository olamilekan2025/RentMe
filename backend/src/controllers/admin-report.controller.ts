
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import { FRAUD_REPORT_STATUSES } from "../models/fraud-report.model";
import {
  adminGetReport,
  adminListReports,
  updateReportStatus,
} from "../services/fraud-report.service";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier.");

const listQuerySchema = z.object({
  status: z.enum(FRAUD_REPORT_STATUSES).optional(),
});

const statusSchema = z.object({
  status: z.enum(FRAUD_REPORT_STATUSES),
  resolutionNotes: z.string().trim().max(2000).optional(),
});

function getAdminUser(res: Response) {
  return res.locals.authUser as { id: string } | undefined;
}

// GET /api/v1/admin/reports
export async function listReports(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted filters.",
      });
      return;
    }

    const reports = await adminListReports(query.data.status);

    res.status(200).json({
      success: true,
      message: "Reports retrieved successfully.",
      data: { reports },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/admin/reports/:id
export async function getReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);

    if (!idValidation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid report identifier.",
      });
      return;
    }

    const report = await adminGetReport(idValidation.data);

    res.status(200).json({
      success: true,
      message: "Report retrieved successfully.",
      data: { report },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Report not found.") {
      res.status(404).json({ success: false, message: error.message });
      return;
    }

    next(error);
  }
}

// PATCH /api/v1/admin/reports/:id/status
export async function updateStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = statusSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success || !adminUser) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    await updateReportStatus(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.status,
      bodyValidation.data.resolutionNotes
    );

    res.status(200).json({
      success: true,
      message: "Report status updated successfully.",
    });
  } catch (error) {
    if (error instanceof Error) {
      const status = error.message === "Report not found." ? 404 : 400;
      res.status(status).json({ success: false, message: error.message });
      return;
    }

    next(error);
  }
}
