
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import {
  approveApplication,
  getApplicationHistory,
  listApplications,
  rejectApplication,
  requestApplicationInformation,
  startReview,
  updateReviewNotes,
} from "../services/admin-application.service";
import {
  reactivateAccount,
  suspendAccount,
} from "../services/enforcement.service";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid application identifier.");

const rejectSchema = z.object({
  reason: z.string().trim().min(5).max(1000),
});

const informationRequestSchema = z.object({
  message: z.string().trim().min(10).max(2000),
});

const reviewNotesSchema = z.object({
  notes: z.string().trim().max(3000),
});

const suspendSchema = z.object({
  reason: z.string().trim().min(5).max(1000),
});

const listQuerySchema = z.object({
  status: z
    .enum(["PENDING", "UNDER_REVIEW", "ACTIVE", "REJECTED", "SUSPENDED"])
    .optional(),
});

function getAdminUser(res: Response) {
  return res.locals.authUser as { id: string } | undefined;
}

function sendApplicationError(
  error: unknown,
  res: Response,
  next: NextFunction
): void {
  if (error instanceof Error) {
    if (
      error.message === "Application not found or already reviewed." ||
      error.message === "Application not found." ||
      error.message === "Invalid application identifier."
    ) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
      return;
    }

    if (error.message.includes("own application")) {
      res.status(403).json({
        success: false,
        message: error.message,
      });
      return;
    }
  }

  next(error);
}

export async function getApplications(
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
        errors: query.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    const applications = await listApplications(query.data.status);

    res.status(200).json({
      success: true,
      message: "Applications retrieved successfully.",
      data: { applications },
    });
  } catch (error) {
    next(error);
  }
}

export async function approve(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const adminUser = getAdminUser(res);

    if (!idValidation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid application identifier.",
      });
      return;
    }

    if (!adminUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const application = await approveApplication(
      idValidation.data,
      adminUser.id
    );

    res.status(200).json({
      success: true,
      message: "Application approved successfully.",
      data: { application },
    });
  } catch (error) {
    sendApplicationError(error, res, next);
  }
}

export async function reject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = rejectSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
        errors: [
          ...(idValidation.success
            ? []
            : [{ field: "id", message: idValidation.error.issues[0]?.message || "Invalid application identifier." }]),
          ...(bodyValidation.success
            ? []
            : bodyValidation.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
              }))),
        ],
      });
      return;
    }

    if (!adminUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const application = await rejectApplication(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.reason
    );

    res.status(200).json({
      success: true,
      message: "Application rejected successfully.",
      data: { application },
    });
  } catch (error) {
    sendApplicationError(error, res, next);
  }
}

// POST /api/v1/admin/applications/:id/request-information
export async function requestInformation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = informationRequestSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success || !adminUser) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    const application = await requestApplicationInformation(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.message
    );

    res.status(200).json({
      success: true,
      message: "Information request sent to the applicant.",
      data: { application },
    });
  } catch (error) {
    sendApplicationError(error, res, next);
  }
}

// POST /api/v1/admin/accounts/:id/suspend
export async function suspend(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = suspendSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success || !adminUser) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    await suspendAccount(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.reason
    );

    res.status(200).json({
      success: true,
      message: "Account suspended and all sessions revoked.",
    });
  } catch (error) {
    if (error instanceof Error) {
      const status = error.message === "User not found." ? 404 : 400;

      res.status(status).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// POST /api/v1/admin/accounts/:id/reactivate
export async function reactivate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !adminUser) {
      res.status(400).json({
        success: false,
        message: "Invalid account identifier.",
      });
      return;
    }

    await reactivateAccount(idValidation.data, adminUser.id);

    res.status(200).json({
      success: true,
      message: "Account reactivated successfully.",
    });
  } catch (error) {
    if (error instanceof Error) {
      const status = error.message === "User not found." ? 404 : 400;

      res.status(status).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// POST /api/v1/admin/applications/:id/start-review
export async function markUnderReview(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !adminUser) {
      res.status(400).json({
        success: false,
        message: "Invalid application identifier.",
      });
      return;
    }

    const application = await startReview(idValidation.data, adminUser.id);

    res.status(200).json({
      success: true,
      message: "Application marked as under review.",
      data: { application },
    });
  } catch (error) {
    sendApplicationError(error, res, next);
  }
}

// PATCH /api/v1/admin/applications/:id/review-notes
export async function saveReviewNotes(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = reviewNotesSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success || !adminUser) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    const application = await updateReviewNotes(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.notes
    );

    res.status(200).json({
      success: true,
      message: "Review notes saved.",
      data: { application },
    });
  } catch (error) {
    sendApplicationError(error, res, next);
  }
}

// GET /api/v1/admin/applications/:id/history
export async function getHistory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);

    if (!idValidation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid application identifier.",
      });
      return;
    }

    const history = await getApplicationHistory(idValidation.data);

    res.status(200).json({
      success: true,
      message: "Application history retrieved.",
      data: { history },
    });
  } catch (error) {
    sendApplicationError(error, res, next);
  }
}
