
import { Types } from "mongoose";

import IdentityVerification, {
  IdentityVerificationStatus,
} from "../models/identity-verification.model";
import Property from "../models/property.model";
import PropertyVerification, {
  PropertyOwnershipType,
  PropertyVerificationStatus,
} from "../models/property-verification.model";
import User, { UserDocument } from "../models/user.model";
import VerificationAuditLog from "../models/verification-audit-log.model";
import VerificationDocument from "../models/verification-document.model";
import { getIdentityVerificationProvider } from "./identity-verification.service";

const VALID_ID_TYPES = [
  "NIN",
  "BVN",
  "PASSPORT",
  "DRIVERS_LICENSE",
  "VOTERS_CARD",
  "OTHER_GOVERNMENT_ID",
] as const;

export type IdentityIdType = (typeof VALID_ID_TYPES)[number];

export interface VerificationStatusResponse {
  account: {
    status: string;
    role: string;
  };
  identity: {
    status: IdentityVerificationStatus;
    provider?: string;
    verifiedAt?: Date;
    expiresAt?: Date;
    failureReason?: string;
  };
  professional: {
    status: string;
  };
  documents: Array<{
    id: string;
    category: string;
    status: string;
    createdAt: Date;
  }>;
  properties: Array<{
    id: string;
    propertyId: string;
    status: PropertyVerificationStatus;
    ownershipType: PropertyOwnershipType;
    createdAt: Date;
  }>;
  application?: UserDocument["application"];
}

function deriveProfessionalStatus(user: UserDocument): string {
  if (user.role !== "AGENT") {
    return "NOT_APPLICABLE";
  }

  switch (user.status) {
    case "PENDING":
      return "UNDER_REVIEW";
    case "ACTIVE":
      return "VERIFIED";
    case "REJECTED":
      return "REJECTED";
    case "SUSPENDED":
      return "SUSPENDED";
    default:
      return "NOT_SUBMITTED";
  }
}

export async function getMyVerificationStatus(
  userId: string
): Promise<VerificationStatusResponse> {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found.");
  }

  const [identity, documents, propertyVerifications] = await Promise.all([
    IdentityVerification.findOne({ user: user._id }),
    VerificationDocument.find({ user: user._id }).sort({ createdAt: -1 }),
    PropertyVerification.find({ applicant: user._id }).sort({
      createdAt: -1,
    }),
  ]);

  return {
    account: {
      status: user.status,
      role: user.role,
    },
    identity: {
      status: identity?.status ?? "NOT_SUBMITTED",
      provider: identity?.provider,
      verifiedAt: identity?.verifiedAt,
      expiresAt: identity?.expiresAt,
      failureReason: identity?.failureReason,
    },
    professional: {
      status: deriveProfessionalStatus(user),
    },
    documents: documents.map((doc) => ({
      id: doc._id.toString(),
      category: doc.category,
      status: doc.status,
      createdAt: doc.createdAt,
    })),
    properties: propertyVerifications.map((pv) => ({
      id: pv._id.toString(),
      propertyId: pv.property.toString(),
      status: pv.status,
      ownershipType: pv.ownershipType,
      createdAt: pv.createdAt,
    })),
    application: user.application,
  };
}

export async function submitIdentityVerification(
  userId: string,
  idType: IdentityIdType
): Promise<{ status: string; provider: string }> {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found.");
  }

  if (user.role !== "LANDLORD" && user.role !== "AGENT") {
    throw new Error(
      "Identity verification is only available for landlord and agent accounts."
    );
  }

  const existing = await IdentityVerification.findOne({ user: user._id });

  if (existing?.status === "VERIFIED") {
    throw new Error("Identity is already verified.");
  }

  if (existing?.status === "UNDER_REVIEW" || existing?.status === "PENDING") {
    throw new Error(
      "An identity verification is already pending review."
    );
  }

  const provider = getIdentityVerificationProvider();
  const result = await provider.submitVerification({
    userId: user._id.toString(),
    fullName: user.fullName,
    idType,
  });

  const verification = existing
    ? await IdentityVerification.findByIdAndUpdate(
        existing._id,
        {
          provider: result.provider,
          providerReference: result.providerReference,
          status: result.status,
          idType,
          failureReason: result.failureReason,
          reviewedBy: undefined,
          reviewNotes: undefined,
        },
        { new: true }
      )
    : await IdentityVerification.create({
        user: user._id,
        provider: result.provider,
        providerReference: result.providerReference,
        status: result.status,
        idType,
        failureReason: result.failureReason,
      });

  await VerificationAuditLog.create({
    actor: user._id,
    action: "IDENTITY_VERIFICATION_SUBMITTED",
    targetType: "IdentityVerification",
    targetId: verification?._id.toString(),
    newStatus: result.status,
    metadata: { provider: result.provider, idType },
  });

  return {
    status: result.status,
    provider: result.provider,
  };
}

export interface PropertyVerificationSubmission {
  propertyId: string;
  ownershipType: PropertyOwnershipType;
  evidenceDocumentIds: string[];
}

export interface VerificationHistoryEntry {
  id: string;
  action: string;
  targetType: string;
  previousStatus?: string;
  newStatus?: string;
  reason?: string;
  createdAt: Date;
}

// Agent-facing verification history — only the actor's own audit entries,
// stripped of internal metadata (no IPs, agents, or sensitive payloads).
export async function getMyVerificationHistory(
  userId: string
): Promise<VerificationHistoryEntry[]> {
  const entries = await VerificationAuditLog.find({
    actor: new Types.ObjectId(userId),
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .select("action targetType previousStatus newStatus reason createdAt");

  return entries.map((entry) => ({
    id: entry._id.toString(),
    action: entry.action,
    targetType: entry.targetType,
    previousStatus: entry.previousStatus,
    newStatus: entry.newStatus,
    reason: entry.reason,
    createdAt: entry.createdAt,
  }));
}

const PROFILE_FIELDS = [
  "agencyName",
  "businessAddress",
  "businessPhone",
  "businessEmail",
  "agencyRegistration",
  "professionalAssociation",
  "operatingLocation",
  "yearsOfExperience",
  "specialization",
  "languages",
  "biography",
] as const;

export type VerificationProfileField = (typeof PROFILE_FIELDS)[number];

export interface VerificationProfileInput {
  agencyName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  agencyRegistration?: string;
  professionalAssociation?: string;
  operatingLocation?: string;
  yearsOfExperience?: number;
  specialization?: string;
  languages?: string[];
  biography?: string;
}

// Agents may update their own professional/agency profile details.
// Verification status is never touched here — only admins approve.
export async function updateMyVerificationProfile(
  userId: string,
  input: VerificationProfileInput
): Promise<UserDocument["application"]> {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found.");
  }

  if (user.role !== "AGENT" && user.role !== "LANDLORD") {
    throw new Error(
      "Profile verification details are only available for agent and landlord accounts."
    );
  }

  const application = user.application ?? {};

  for (const field of PROFILE_FIELDS) {
    const value = input[field];
    if (value !== undefined) {
      (application as Record<string, unknown>)[field] = value;
    }
  }

  user.application = application;
  await user.save();

  await VerificationAuditLog.create({
    actor: user._id,
    action: "VERIFICATION_PROFILE_UPDATED",
    targetType: "User",
    targetId: user._id.toString(),
    metadata: { fields: PROFILE_FIELDS.filter((f) => input[f] !== undefined) },
  });

  return user.application;
}

export async function submitPropertyVerification(
  userId: string,
  input: PropertyVerificationSubmission
): Promise<{ id: string; status: string }> {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found.");
  }

  if (user.role !== "LANDLORD" && user.role !== "AGENT") {
    throw new Error(
      "Only landlords and agents can submit property verification."
    );
  }

  if (!Types.ObjectId.isValid(input.propertyId)) {
    throw new Error("Invalid property identifier.");
  }

  const property = await Property.findById(input.propertyId);

  if (!property) {
    throw new Error("Property not found.");
  }

  if (property.owner.toString() !== user._id.toString()) {
    throw new Error(
      "You can only submit verification for properties you manage."
    );
  }

  const evidenceIds = input.evidenceDocumentIds
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  if (evidenceIds.length === 0) {
    throw new Error(
      "Please attach at least one supporting document for verification."
    );
  }

  // Evidence documents must belong to the applicant.
  const ownedDocs = await VerificationDocument.countDocuments({
    _id: { $in: evidenceIds },
    user: user._id,
  });

  if (ownedDocs !== evidenceIds.length) {
    throw new Error(
      "One or more evidence documents could not be found on your account."
    );
  }

  const existing = await PropertyVerification.findOne({
    property: property._id,
    applicant: user._id,
    status: { $in: ["PENDING", "UNDER_REVIEW"] },
  });

  if (existing) {
    throw new Error(
      "A verification request for this property is already under review."
    );
  }

  const verification = await PropertyVerification.create({
    property: property._id,
    applicant: user._id,
    ownershipType: input.ownershipType,
    status: "PENDING",
    submittedEvidence: evidenceIds,
  });

  property.verificationStatus = "PENDING";
  await property.save();

  await VerificationAuditLog.create({
    actor: user._id,
    action: "PROPERTY_VERIFICATION_SUBMITTED",
    targetType: "PropertyVerification",
    targetId: verification._id.toString(),
    newStatus: "PENDING",
    metadata: {
      propertyId: property._id.toString(),
      ownershipType: input.ownershipType,
    },
  });

  return {
    id: verification._id.toString(),
    status: verification.status,
  };
}
