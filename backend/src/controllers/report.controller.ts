
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import { FRAUD_REPORT_CATEGORIES } from "../models/fraud-report.model";
import {
  createFraudReport,
  listMyReports,
} from "../services/fraud-report.service";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier.");

const createReportSchema = z
  .object({
    category: z.enum(FRAUD_REPORT_CATEGORIES),
    description: z.string().trim().min(10).max(3000),
    reportedUserId: objectIdSchema.optional(),
    propertyId: objectIdSchema.optional(),
    contactInfo: z.string().trim().max(200).optional(),
  })
  .refine(
    (data) => data.reportedUserId || data.propertyId,
    { message: "Specify the account or property being reported." }
  );

function getAuthUser(res: Response) {
  return res.locals.authUser as { id: string } | undefined;
}

// POST /api/v1/reports
export async function createReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthUser(res);
    const validation = createReportSchema.safeParse(req.body);

    if (!user || !validation.success) {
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

    const result = await createFraudReport(user.id, {
      category: validation.data.category,
      description: validation.data.description,
      reportedUserId: validation.data.reportedUserId,
      propertyId: validation.data.propertyId,
      contactInfo: validation.data.contactInfo,
    });

    res.status(201).json({
      success: true,
      message: "Your report has been submitted for review.",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// GET /api/v1/reports/me
export async function myReports(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthUser(res);

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const reports = await listMyReports(user.id);

    res.status(200).json({
      success: true,
      message: "Your reports retrieved successfully.",
      data: { reports },
    });
  } catch (error) {
    next(error);
  }
}
