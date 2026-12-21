import { Request, Response } from "express";

import IdentityVerification from "../models/identity-verification.model";
import Property, { PROPERTY_TYPES } from "../models/property.model";
import User from "../models/user.model";

// GET /api/v1/public/overview
// Aggregate, public-safe marketplace statistics derived from real records.
export async function getOverview(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const availableFilter: Record<string, unknown> = {
      status: "AVAILABLE",
      isSample: { $ne: true },
    };

    const [
      totalProperties,
      totalAgents,
      towns,
      types,
      townGroups,
      verifiedUserIds,
    ] = await Promise.all([
      Property.countDocuments(availableFilter),
      User.countDocuments({ role: "AGENT", status: "ACTIVE" }),
      Property.find(availableFilter).distinct("town"),
      Property.find(availableFilter).distinct("type"),
      Property.aggregate<{ _id: string; count: number }>([
        { $match: availableFilter },
        { $group: { _id: "$town", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 12 },
      ]),
      IdentityVerification.find({ status: "VERIFIED" }).distinct("user"),
    ]);

    const verifiedAgents = await User.countDocuments({
      role: "AGENT",
      status: "ACTIVE",
      _id: { $in: verifiedUserIds },
    });

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalProperties,
          totalAgents,
          verifiedAgents,
          townsCovered: towns.length,
        },
        towns: (towns as string[]).sort((a, b) => a.localeCompare(b)),
        types: (types as string[])
          .filter((t): t is (typeof PROPERTY_TYPES)[number] =>
            (PROPERTY_TYPES as readonly string[]).includes(t)
          )
          .sort(),
        popularTowns: townGroups.map((group) => ({
          town: group._id,
          count: group.count,
        })),
      },
    });
  } catch (error) {
    console.error("Public overview error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load marketplace overview.",
    });
  }
}

// GET /api/v1/public/locations
// Per-town aggregates computed from available property records.
export async function getLocations(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const groups = await Property.aggregate<{
      _id: string;
      count: number;
      averagePrice: number;
      image?: string;
    }>([
      {
        $match: { status: "AVAILABLE", isSample: { $ne: true } },
      },
      {
        $group: {
          _id: "$town",
          count: { $sum: 1 },
          averagePrice: { $avg: "$price" },
          image: { $first: { $arrayElemAt: ["$images", 0] } },
        },
      },
      { $sort: { count: -1, _id: 1 } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        locations: groups.map((group) => ({
          town: group._id,
          propertyCount: group.count,
          averagePrice: Math.round(group.averagePrice),
          image: group.image || null,
        })),
      },
    });
  } catch (error) {
    console.error("Public locations error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load locations.",
    });
  }
}
