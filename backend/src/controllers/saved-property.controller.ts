
import mongoose from "mongoose";
import { Request, Response } from "express";

import Property from "../models/property.model";
import SavedProperty from "../models/saved-property.model";

interface AuthenticatedUser {
  id: string;
}

function getAuthenticatedUser(res: Response): AuthenticatedUser | null {
  return (res.locals.authUser as AuthenticatedUser | undefined) ?? null;
}

// GET /api/v1/saved-properties
// Retrieve the logged-in user's saved properties.
export async function getSavedProperties(
  _req: Request,
  res: Response
): Promise<void> {
  const user = getAuthenticatedUser(res);

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  const savedProperties = await SavedProperty.find({
    user: user.id,
  })
    .sort({ createdAt: -1 })
    .populate({
      path: "property",
      match: { isSample: { $ne: true } },
      select:
        "slug title description town address type bedrooms bathrooms price rentPeriod images features isFeatured status",
    });

  res.status(200).json({
    success: true,
    message: "Saved properties retrieved successfully.",
    data: {
      savedProperties,
    },
  });
}

// POST /api/v1/saved-properties/:propertyId
// Save a property for the logged-in user.
export async function saveProperty(
  req: Request,
  res: Response
): Promise<void> {
  const user = getAuthenticatedUser(res);
  const { propertyId } = req.params;

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  if (!mongoose.isValidObjectId(propertyId)) {
    res.status(400).json({
      success: false,
      message: "Invalid property ID.",
    });
    return;
  }

  const property = await Property.findOne({
    _id: propertyId,
    status: "AVAILABLE",
    isSample: { $ne: true },
  });

  if (!property) {
    res.status(404).json({
      success: false,
      message: "Property not found or no longer available.",
    });
    return;
  }

  try {
    const savedProperty = await SavedProperty.create({
      user: user.id,
      property: property._id,
    });

    res.status(201).json({
      success: true,
      message: "Property saved successfully.",
      data: {
        savedProperty,
      },
    });
  } catch (error) {
    // MongoDB duplicate-key error: the user already saved this property.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "You have already saved this property.",
      });
      return;
    }

    throw error;
  }
}

// DELETE /api/v1/saved-properties/:propertyId
// Remove a property from the logged-in user's saved list.
export async function removeSavedProperty(
  req: Request,
  res: Response
): Promise<void> {
  const user = getAuthenticatedUser(res);
  const { propertyId } = req.params;

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  if (!mongoose.isValidObjectId(propertyId)) {
    res.status(400).json({
      success: false,
      message: "Invalid property ID.",
    });
    return;
  }

  const savedProperty = await SavedProperty.findOneAndDelete({
    user: user.id,
    property: propertyId,
  });

  if (!savedProperty) {
    res.status(404).json({
      success: false,
      message: "This property is not in your saved list.",
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "Property removed from saved properties.",
    data: {
      savedProperty,
    },
  });
}
