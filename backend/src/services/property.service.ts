
import { randomBytes } from "crypto";
import { Types } from "mongoose";

import Property, {
  PropertyStatus,
  PropertyType,
} from "../models/property.model";
import User from "../models/user.model";

export interface CreatePropertyInput {
  title: string;
  description: string;
  town: string;
  address: string;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  price: number;
  images?: string[];
  features?: string[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

async function generateUniqueSlug(title: string): Promise<string> {
  const base = slugify(title) || "property";

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = `${base}-${randomBytes(3).toString("hex")}`;
    const exists = await Property.exists({ slug });

    if (!exists) {
      return slug;
    }
  }

  return `${base}-${Date.now()}`;
}

export async function createProperty(
  ownerId: string,
  input: CreatePropertyInput
): Promise<{ id: string; slug: string }> {
  const owner = await User.findById(ownerId);

  if (!owner || (owner.role !== "LANDLORD" && owner.role !== "AGENT")) {
    throw new Error(
      "Only approved landlords and agents can create listings."
    );
  }

  if (owner.status !== "ACTIVE") {
    throw new Error("Your account must be active to create listings.");
  }

  const slug = await generateUniqueSlug(input.title);

  const property = await Property.create({
    owner: new Types.ObjectId(ownerId),
    slug,
    title: input.title.trim(),
    description: input.description.trim(),
    town: input.town.trim(),
    address: input.address.trim(),
    type: input.type,
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    price: input.price,
    images: input.images ?? [],
    features: input.features ?? [],
    // New listings are never auto-verified.
    verificationStatus: "NOT_SUBMITTED",
    status: "AVAILABLE",
  });

  return { id: property._id.toString(), slug: property.slug };
}

function serializeProperty(property: {
  _id: unknown;
  slug: string;
  title: string;
  description: string;
  town: string;
  address: string;
  type: string;
  bedrooms: number;
  bathrooms: number;
  price: number;
  images: string[];
  status: string;
  verificationStatus: string;
  verifiedAt?: Date;
  updatedAt: Date;
  createdAt: Date;
  availabilityHistory?: Array<{
    previousStatus: string;
    newStatus: string;
    note?: string;
    changedBy: unknown;
    changedAt: Date;
  }>;
}) {
  return {
    id: String(property._id),
    slug: property.slug,
    title: property.title,
    description: property.description,
    town: property.town,
    address: property.address,
    type: property.type,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    price: property.price,
    images: property.images,
    status: property.status,
    verificationStatus: property.verificationStatus,
    verifiedAt: property.verifiedAt,
    updatedAt: property.updatedAt,
    createdAt: property.createdAt,
    availabilityHistory: (property.availabilityHistory ?? []).map(
      (entry) => ({
        previousStatus: entry.previousStatus,
        newStatus: entry.newStatus,
        note: entry.note,
        changedBy:
          entry.changedBy == null ? undefined : String(entry.changedBy),
        changedAt: entry.changedAt,
      })
    ),
  };
}

export interface MyListingsQuery {
  search?: string;
  type?: string;
  status?: string;
  town?: string;
  sort?: "newest" | "oldest";
  page?: number;
  limit?: number;
}

const MY_LISTINGS_PAGE_SIZE = 12;
const MY_LISTINGS_MAX_PAGE_SIZE = 50;

export async function listMyProperties(
  ownerId: string,
  query: MyListingsQuery = {}
) {
  const filter: Record<string, unknown> = {
    owner: new Types.ObjectId(ownerId),
    isSample: { $ne: true },
  };

  if (query.search?.trim()) {
    filter.title = {
      $regex: query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }
  if (query.type) {
    filter.type = query.type;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.town?.trim()) {
    filter.town = {
      $regex: query.town.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }

  const sortDirection = query.sort === "oldest" ? 1 : -1;

  const ownerFilter = {
    owner: new Types.ObjectId(ownerId),
    isSample: { $ne: true },
  };

  const [statsRows, total] = await Promise.all([
    Property.aggregate([
      { $match: ownerFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Property.countDocuments(filter),
  ]);

  const stats = { total: 0, available: 0, rented: 0 };
  for (const row of statsRows) {
    stats.total += row.count;
    if (row._id === "AVAILABLE") stats.available = row.count;
    if (row._id === "RENTED") stats.rented = row.count;
  }

  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(
    MY_LISTINGS_MAX_PAGE_SIZE,
    Math.max(1, query.limit ?? MY_LISTINGS_PAGE_SIZE)
  );

  const properties = await Property.find(filter)
    .sort({ createdAt: sortDirection })
    .skip((page - 1) * limit)
    .limit(limit);

  return {
    properties: properties.map(serializeProperty),
    stats,
    pagination: {
      page,
      pageSize: limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

const MAX_AVAILABILITY_HISTORY = 50;

export async function updatePropertyAvailability(
  ownerId: string,
  propertyId: string,
  status: PropertyStatus,
  note?: string
) {
  const property = await Property.findOne({
    _id: propertyId,
    owner: new Types.ObjectId(ownerId),
  });

  if (!property) {
    throw new Error("Property not found.");
  }

  if (property.status !== status) {
    property.availabilityHistory.push({
      previousStatus: property.status,
      newStatus: status,
      note: note?.trim() || undefined,
      changedBy: new Types.ObjectId(ownerId),
      changedAt: new Date(),
    });

    if (property.availabilityHistory.length > MAX_AVAILABILITY_HISTORY) {
      property.availabilityHistory =
        property.availabilityHistory.slice(-MAX_AVAILABILITY_HISTORY);
    }

    property.status = status;
    await property.save();
  }

  return serializeProperty(property);
}
