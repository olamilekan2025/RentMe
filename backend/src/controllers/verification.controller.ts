
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import {
  getMyVerificationHistory,
  getMyVerificationStatus,
  submitIdentityVerification,
  submitPropertyVerification,
  updateMyVerificationProfile,
} from "../services/verification.service";

const identitySubmitSchema = z.object({
  idType: z.enum([
    "NIN",
    "BVN",
    "PASSPORT",
    "DRIVERS_LICENSE",
    "VOTERS_CARD",
    "OTHER_GOVERNMENT_ID",
  ]),
  consent: z.literal(true),
});

const propertySubmitSchema = z.object({
  propertyId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid property identifier."),
  ownershipType: z.enum([
    "OWNER",
    "PROPERTY_MANAGER",
    "COMPANY_REPRESENTATIVE",
    "OTHER",
  ]),
  evidenceDocumentIds: z
    .array(z.string().regex(/^[a-f\d]{24}$/i))
    .min(1)
    .max(10),
});

function getAuthUser(res: Response) {
  return res.locals.authUser as { id: string } | undefined;
}

function badRequest(res: Response) {
  res.status(400).json({
    success: false,
    message: "Please check the submitted information.",
  });
}

// GET /api/v1/verification/status/me
export async function getStatus(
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

    const status = await getMyVerificationStatus(user.id);

    res.status(200).json({
      success: true,
      message: "Verification status retrieved.",
      data: status,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/verification/identity/submit
export async function submitIdentity(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthUser(res);
    const validation = identitySubmitSchema.safeParse(req.body);

    if (!user || !validation.success) {
      badRequest(res);
      return;
    }

    const result = await submitIdentityVerification(
      user.id,
      validation.data.idType
    );

    res.status(201).json({
      success: true,
      message: "Identity verification submitted for review.",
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

// GET /api/v1/verification/history/me
export async function getHistory(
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

    const history = await getMyVerificationHistory(user.id);

    res.status(200).json({
      success: true,
      message: "Verification history retrieved.",
      data: { history },
    });
  } catch (error) {
    next(error);
  }
}

const profileUpdateSchema = z.object({
  agencyName: z.string().trim().max(200).optional(),
  businessAddress: z.string().trim().max(500).optional(),
  businessPhone: z.string().trim().max(30).optional(),
  businessEmail: z.string().trim().email().max(254).optional(),
  agencyRegistration: z.string().trim().max(200).optional(),
  professionalAssociation: z.string().trim().max(200).optional(),
  operatingLocation: z.string().trim().max(200).optional(),
  yearsOfExperience: z.number().int().min(0).max(80).optional(),
  specialization: z.string().trim().max(300).optional(),
  languages: z.array(z.string().trim().max(60)).max(10).optional(),
  biography: z.string().trim().max(2000).optional(),
});

// PATCH /api/v1/verification/profile/me
export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthUser(res);
    const validation = profileUpdateSchema.safeParse(req.body);

    if (!user || !validation.success) {
      badRequest(res);
      return;
    }

    const application = await updateMyVerificationProfile(
      user.id,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Verification profile updated.",
      data: { application },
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

// POST /api/v1/verification/property/submit
export async function submitProperty(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthUser(res);
    const validation = propertySubmitSchema.safeParse(req.body);

    if (!user || !validation.success) {
      badRequest(res);
      return;
    }

    const result = await submitPropertyVerification(user.id, {
      propertyId: validation.data.propertyId,
      ownershipType: validation.data.ownershipType,
      evidenceDocumentIds: validation.data.evidenceDocumentIds,
    });

    res.status(201).json({
      success: true,
      message: "Property verification submitted for review.",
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
