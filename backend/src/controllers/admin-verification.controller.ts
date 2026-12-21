
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import {
  getApplicationDetail,
  getVerificationQueue,
  updateDocumentStatus,
  updateIdentityVerificationStatus,
  updatePropertyVerificationStatus,
} from "../services/admin-verification.service";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier.");

const identityStatusSchema = z.object({
  status: z.enum(["VERIFIED", "REJECTED"]),
  notes: z.string().trim().max(2000).optional(),
});

const propertyStatusSchema = z.object({
  status: z.enum(["VERIFIED", "REJECTED", "SUSPENDED", "UNDER_REVIEW"]),
  notes: z.string().trim().max(2000).optional(),
});

const documentStatusSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "UNDER_REVIEW"]),
  rejectionReason: z.string().trim().max(1000).optional(),
});

function getAdminUser(res: Response) {
  return res.locals.authUser as { id: string } | undefined;
}

function badRequest(res: Response, message = "Please check the submitted information.") {
  res.status(400).json({ success: false, message });
}

function notFound(res: Response, message: string) {
  res.status(404).json({ success: false, message });
}

// GET /api/v1/admin/verifications
export async function getVerificationQueueHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const queue = await getVerificationQueue();

    res.status(200).json({
      success: true,
      message: "Verification queue retrieved.",
      data: queue,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/admin/verifications/applications/:userId
export async function getApplicationDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.userId);

    if (!idValidation.success) {
      badRequest(res, "Invalid user identifier.");
      return;
    }

    const detail = await getApplicationDetail(idValidation.data);

    res.status(200).json({
      success: true,
      message: "Application detail retrieved.",
      data: detail,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Application not found.") {
      notFound(res, error.message);
      return;
    }

    next(error);
  }
}

// PATCH /api/v1/admin/verifications/identity/:id
export async function updateIdentityStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = identityStatusSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success || !adminUser) {
      badRequest(res);
      return;
    }

    await updateIdentityVerificationStatus(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.status,
      bodyValidation.data.notes
    );

    res.status(200).json({
      success: true,
      message: `Identity verification marked as ${bodyValidation.data.status.toLowerCase()}.`,
    });
  } catch (error) {
    if (error instanceof Error) {
      const status = error.message.includes("not found") ? 404 : 400;
      res.status(status).json({ success: false, message: error.message });
      return;
    }

    next(error);
  }
}

// PATCH /api/v1/admin/verifications/property/:id
export async function updatePropertyStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = propertyStatusSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success || !adminUser) {
      badRequest(res);
      return;
    }

    await updatePropertyVerificationStatus(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.status,
      bodyValidation.data.notes
    );

    res.status(200).json({
      success: true,
      message: `Property verification updated to ${bodyValidation.data.status.toLowerCase()}.`,
    });
  } catch (error) {
    if (error instanceof Error) {
      const status = error.message.includes("not found") ? 404 : 400;
      res.status(status).json({ success: false, message: error.message });
      return;
    }

    next(error);
  }
}

// PATCH /api/v1/admin/verifications/documents/:id
export async function updateDocumentStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.id);
    const bodyValidation = documentStatusSchema.safeParse(req.body);
    const adminUser = getAdminUser(res);

    if (!idValidation.success || !bodyValidation.success || !adminUser) {
      badRequest(res);
      return;
    }

    await updateDocumentStatus(
      idValidation.data,
      adminUser.id,
      bodyValidation.data.status,
      bodyValidation.data.rejectionReason
    );

    res.status(200).json({
      success: true,
      message: `Document marked as ${bodyValidation.data.status.toLowerCase()}.`,
    });
  } catch (error) {
    if (error instanceof Error) {
      const status = error.message.includes("not found") ? 404 : 400;
      res.status(status).json({ success: false, message: error.message });
      return;
    }

    next(error);
  }
}
