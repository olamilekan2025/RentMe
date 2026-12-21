import { Types } from "mongoose";

import IdentityVerification from "../models/identity-verification.model";
import Property from "../models/property.model";
import User, { UserDocument } from "../models/user.model";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

function agentSlug(user: UserDocument): string {
  const base = slugify(user.fullName) || "agent";
  return `${base}-${user._id.toString().slice(-6)}`;
}

// Lazily assign public slugs to active agents that predate the field.
async function ensurePublicSlugs(users: UserDocument[]): Promise<void> {
  const missing = users.filter((u) => !u.publicSlug);
  if (missing.length === 0) return;

  await Promise.all(
    missing.map((u) =>
      User.updateOne(
        { _id: u._id },
        { $set: { publicSlug: agentSlug(u) } }
      ).then(() => {
        u.publicSlug = agentSlug(u);
      })
    )
  );
}

export interface PublicAgent {
  id: string;
  slug: string;
  fullName: string;
  agencyName?: string;
  operatingLocation?: string;
  yearsOfExperience?: number;
  specialization?: string;
  languages?: string[];
  biography?: string;
  professionalAssociation?: string;
  isVerified: boolean;
  activeListings: number;
  locationsServed: string[];
  memberSince: Date;
}

interface ListingStats {
  count: number;
  towns: string[];
}

function serializeAgent(
  user: UserDocument,
  verifiedIds: Set<string>,
  listingStats: Map<string, ListingStats>
): PublicAgent {
  const app = user.application;
  const stats = listingStats.get(user._id.toString());
  const locations = new Set<string>();

  if (app?.operatingLocation) locations.add(app.operatingLocation);
  stats?.towns.forEach((town) => locations.add(town));

  return {
    id: user._id.toString(),
    slug: user.publicSlug ?? agentSlug(user),
    fullName: user.fullName,
    agencyName: app?.agencyName,
    operatingLocation: app?.operatingLocation,
    yearsOfExperience: app?.yearsOfExperience,
    specialization: app?.specialization,
    languages: app?.languages,
    biography: app?.biography,
    professionalAssociation: app?.professionalAssociation,
    isVerified: verifiedIds.has(user._id.toString()),
    activeListings: stats?.count ?? 0,
    locationsServed: Array.from(locations).sort(),
    memberSince: user.createdAt,
  };
}

async function getVerifiedAgentIds(): Promise<Set<string>> {
  const ids = await IdentityVerification.find({ status: "VERIFIED" }).distinct(
    "user"
  );
  return new Set(ids.map((id) => id.toString()));
}

async function getListingStats(
  agentIds: Types.ObjectId[]
): Promise<Map<string, ListingStats>> {
  const rows = await Property.aggregate<{
    _id: Types.ObjectId;
    count: number;
    towns: string[];
  }>([
    {
      $match: {
        owner: { $in: agentIds },
        status: "AVAILABLE",
        isSample: { $ne: true },
      },
    },
    {
      $group: {
        _id: "$owner",
        count: { $sum: 1 },
        towns: { $addToSet: "$town" },
      },
    },
  ]);

  return new Map(
    rows.map((row) => [
      row._id.toString(),
      { count: row.count, towns: row.towns.filter(Boolean) },
    ])
  );
}

export interface ListPublicAgentsInput {
  search?: string;
  location?: string;
  verified?: "true" | "false";
  page: number;
  limit: number;
}

export async function listPublicAgents(input: ListPublicAgentsInput) {
  const filter: Record<string, unknown> = {
    role: "AGENT",
    status: "ACTIVE",
  };

  if (input.search) {
    const term = input.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(term, "i");
    filter.$or = [
      { fullName: regex },
      { "application.agencyName": regex },
      { "application.operatingLocation": regex },
      { "application.specialization": regex },
    ];
  }

  if (input.location) {
    const regex = new RegExp(
      input.location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    filter["application.operatingLocation"] = regex;
  }

  const verifiedIds = await getVerifiedAgentIds();

  if (input.verified === "true") {
    filter._id = { $in: Array.from(verifiedIds).map((id) => new Types.ObjectId(id)) };
  } else if (input.verified === "false") {
    filter._id = {
      $nin: Array.from(verifiedIds).map((id) => new Types.ObjectId(id)),
    };
  }

  const skip = (input.page - 1) * input.limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(
        "fullName publicSlug application createdAt"
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(input.limit)
      .lean<UserDocument[]>(),
    User.countDocuments(filter),
  ]);

  // Slugs are needed for serialization; backfill in-memory for lean docs.
  const hydrated = users.map((u) => {
    const doc = u as UserDocument;
    if (!doc.publicSlug) doc.publicSlug = agentSlug(doc);
    return doc;
  });

  const stats = await getListingStats(
    hydrated.map((u) => u._id as Types.ObjectId)
  );

  // Persist missing slugs in the background (non-blocking).
  const missing = users.filter((u) => !u.publicSlug);
  if (missing.length > 0) {
    void Promise.all(
      missing.map((u) =>
        User.updateOne(
          { _id: u._id },
          { $set: { publicSlug: agentSlug(u as UserDocument) } }
        )
      )
    ).catch(() => undefined);
  }

  return {
    agents: hydrated.map((u) => serializeAgent(u, verifiedIds, stats)),
    pagination: {
      total,
      page: input.page,
      limit: input.limit,
      totalPages: Math.ceil(total / input.limit),
    },
  };
}

export async function getPublicAgentBySlug(slug: string) {
  let user = (await User.findOne({
    publicSlug: slug,
    role: "AGENT",
    status: "ACTIVE",
  }).lean()) as UserDocument | null;

  if (!user) {
    // Backfill slugs for agents created before the field existed, then retry.
    const agents = (await User.find({
      role: "AGENT",
      status: "ACTIVE",
      publicSlug: { $exists: false },
    }).limit(500)) as UserDocument[];

    if (agents.length > 0) {
      await ensurePublicSlugs(agents);
      user = (await User.findOne({
        publicSlug: slug,
        role: "AGENT",
        status: "ACTIVE",
      }).lean()) as UserDocument | null;
    }
  }

  if (!user) {
    return null;
  }

  if (!user.publicSlug) {
    user.publicSlug = agentSlug(user);
  }

  const [verifiedIds, stats] = await Promise.all([
    getVerifiedAgentIds(),
    getListingStats([user._id as Types.ObjectId]),
  ]);

  return serializeAgent(user, verifiedIds, stats);
}
