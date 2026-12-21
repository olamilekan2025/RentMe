
import { Request, Response } from "express";

import Property from "../models/property.model";

export async function getProperties(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {
      status: "AVAILABLE",
      isSample: { $ne: true },
    };

    if (typeof req.query.town === "string" && req.query.town.trim()) {
      filter.town = new RegExp(
        req.query.town.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
    }

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const term = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: new RegExp(term, "i") },
        { town: new RegExp(term, "i") },
        { address: new RegExp(term, "i") },
      ];
    }

    if (req.query.featured === "true") {
      filter.isFeatured = true;
    }

    if (typeof req.query.type === "string" && req.query.type.trim()) {
      filter.type = req.query.type.trim();
    }

    if (typeof req.query.bedrooms === "string") {
      const bedrooms = Number(req.query.bedrooms);

      if (Number.isInteger(bedrooms) && bedrooms >= 0) {
        filter.bedrooms = bedrooms;
      }
    }

    if (typeof req.query.minBedrooms === "string") {
      const minBedrooms = Number(req.query.minBedrooms);

      if (Number.isInteger(minBedrooms) && minBedrooms >= 0) {
        filter.bedrooms = { $gte: minBedrooms };
      }
    }

    const minPrice = Number(req.query.minPrice);
    const maxPrice = Number(req.query.maxPrice);

    if (
      (req.query.minPrice !== undefined && Number.isFinite(minPrice)) ||
      (req.query.maxPrice !== undefined && Number.isFinite(maxPrice))
    ) {
      const priceFilter: Record<string, number> = {};

      if (req.query.minPrice !== undefined && Number.isFinite(minPrice)) {
        priceFilter.$gte = minPrice;
      }

      if (req.query.maxPrice !== undefined && Number.isFinite(maxPrice)) {
        priceFilter.$lte = maxPrice;
      }

      filter.price = priceFilter;
    }

    const sortBy = typeof req.query.sort === "string" ? req.query.sort : "";
    const sort: Record<string, 1 | -1> =
      sortBy === "price_asc"
        ? { price: 1, createdAt: -1 }
        : sortBy === "price_desc"
          ? { price: -1, createdAt: -1 }
          : sortBy === "oldest"
            ? { createdAt: 1 }
            : sortBy === "newest"
              ? { createdAt: -1 }
              : { isFeatured: -1, createdAt: -1 };

    const [properties, total] = await Promise.all([
      Property.find(filter)
        .select("-owner")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),

      Property.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        properties,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Get properties error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve properties.",
    });
  }
}

export async function getPropertyBySlug(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const property = await Property.findOne({
      slug: req.params.slug,
      status: "AVAILABLE",
      isSample: { $ne: true },
    })
      .select("-owner")
      .lean();

    if (!property) {
      res.status(404).json({
        success: false,
        message: "Property not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        property,
      },
    });
  } catch (error) {
    console.error("Get property by slug error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve this property.",
    });
  }
}
