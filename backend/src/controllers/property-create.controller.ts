
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import mongoose from "mongoose";

import {
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type PropertyStatus,
} from "../models/property.model";
import {
  createProperty,
  listMyProperties,
  updatePropertyAvailability,
} from "../services/property.service";
import { storePublicPropertyImage } from "../services/document-storage.service";

const createPropertySchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(20).max(5000),
  town: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(300),
  type: z.enum(PROPERTY_TYPES),
  bedrooms: z.number().int().min(0).max(30),
  bathrooms: z.number().int().min(0).max(30),
  price: z.number().int().min(1),
  images: z.array(z.string().trim().max(500)).max(20).optional(),
  features: z.array(z.string().trim().max(100)).max(30).optional(),
});

function getAuthUser(res: Response) {
  return res.locals.authUser as { id: string; role: string } | undefined;
}

// POST /api/v1/properties
export async function create(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthUser(res);
    const validation = createPropertySchema.safeParse(req.body);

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

    const result = await createProperty(user.id, validation.data);

    res.status(201).json({
      success: true,
      message: "Property listing created successfully.",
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

const availabilitySchema = z.object({
  status: z.enum(PROPERTY_STATUSES),
  note: z.string().trim().max(500).optional(),
});

// PATCH /api/v1/properties/:id/availability
export async function updateAvailability(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthUser(res);
    const { id } = req.params;
    const validation = availabilitySchema.safeParse(req.body);

    if (
      !user ||
      typeof id !== "string" ||
      !mongoose.isValidObjectId(id) ||
      !validation.success
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid availability status.",
        errors: validation.success
          ? []
          : validation.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
      });
      return;
    }

    const property = await updatePropertyAvailability(
      user.id,
      id,
      validation.data.status as PropertyStatus,
      validation.data.note
    );

    res.status(200).json({
      success: true,
      message: "Property availability updated successfully.",
      data: { property },
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

// POST /api/v1/properties/images
export async function uploadImage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const file = req.file;

    if (!file?.buffer) {
      res.status(400).json({
        success: false,
        message: "Please choose an image to upload.",
      });
      return;
    }

    const imageUrl = await storePublicPropertyImage(file.buffer);

    res.status(201).json({
      success: true,
      message: "Image uploaded successfully.",
      data: { imageUrl },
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

// GET /api/v1/properties/mine
export async function mine(
  req: Request,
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

    const { search, type, status, town, sort, page, limit } = req.query;

    const result = await listMyProperties(user.id, {
      search: typeof search === "string" ? search : undefined,
      type: typeof type === "string" ? type : undefined,
      status: typeof status === "string" ? status : undefined,
      town: typeof town === "string" ? town : undefined,
      sort: sort === "oldest" ? "oldest" : "newest",
      page: typeof page === "string" ? Number(page) : undefined,
      limit: typeof limit === "string" ? Number(limit) : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Your listings retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
