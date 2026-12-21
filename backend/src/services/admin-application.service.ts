
import { Types } from "mongoose";

import User, { UserDocument, UserRole } from "../models/user.model";
import IdentityVerification from "../models/identity-verification.model";
import PropertyVerification from "../models/property-verification.model";
import RefreshToken from "../models/refresh-token.model";
import VerificationAuditLog from "../models/verification-audit-log.model";
import VerificationDocument from "../models/verification-document.model";
import {
  notifyAdmins,
  notifyUserById,
  notificationTemplates,
} from "./notification.service";

export interface ApplicationSummary {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: string;
  application?: UserDocument["application"];
  identityVerificationStatus?: string;
  createdAt: Date;
  updatedAt: Date;
}

function toSummary(user: UserDocument): ApplicationSummary {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    application: user.application,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

const REVIEWABLE_STATUSES = ["PENDING", "UNDER_REVIEW"] as const;

async function findPendingApplication(
  applicationId: string
): Promise<UserDocument | null> {
  if (!Types.ObjectId.isValid(applicationId)) {
    return null;
  }

  return User.findOne({
    _id: new Types.ObjectId(applicationId),
    role: { $in: ["LANDLORD", "AGENT"] },
    status: { $in: [...REVIEWABLE_STATUSES] },
  });
}

function assertNotSelfApplication(
  user: UserDocument,
  adminUserId: string
): void {
  if (user._id.toString() === adminUserId) {
    throw new Error(
      "You cannot perform review actions on your own application."
    );
  }
}

export async function listApplications(
  status?: string
): Promise<ApplicationSummary[]> {
  const filter: Record<string, unknown> = {
    role: { $in: ["LANDLORD", "AGENT"] },
  };

  if (status) {
    filter.status = status;
  }

  const users = await User.find(filter)
    .populate("application.reviewedBy", "fullName")
    .sort({ createdAt: -1 });

  const identityVerifications = await IdentityVerification.find({
    user: { $in: users.map((user) => user._id) },
  }).select("user status");

  const verificationStatusByUser = new Map(
    identityVerifications.map((verification) => [
      verification.user.toString(),
      verification.status,
    ])
  );

  return users.map((user) => ({
    ...toSummary(user),
    identityVerificationStatus: verificationStatusByUser.get(
      user._id.toString()
    ),
  }));
}

export async function approveApplication(
  applicationId: string,
  adminUserId: string
): Promise<ApplicationSummary> {
  const user = await findPendingApplication(applicationId);

  if (!user) {
    throw new Error("Application not found or already reviewed.");
  }

  assertNotSelfApplication(user, adminUserId);

  const previousStatus = user.status;

  user.status = "ACTIVE";
  user.application = {
    ...user.application,
    reviewedAt: new Date(),
    reviewedBy: new Types.ObjectId(adminUserId),
    rejectionReason: undefined,
    informationRequested: undefined,
    informationRequestedAt: undefined,
  };

  await user.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminUserId),
    action: "APPLICATION_APPROVED",
    targetType: "User",
    targetId: user._id.toString(),
    previousStatus,
    newStatus: "ACTIVE",
  });

  const template = notificationTemplates.applicationApproved(user.role);
  await notifyUserById(user._id.toString(), template.subject, template.body, "accountUpdates", {
    type: "ACCOUNT",
    link: user.role === "AGENT" ? "/dashboard/agent" : "/dashboard/landlord",
  });

  return toSummary(user);
}

export async function rejectApplication(
  applicationId: string,
  adminUserId: string,
  reason: string
): Promise<ApplicationSummary> {
  const user = await findPendingApplication(applicationId);

  if (!user) {
    throw new Error("Application not found or already reviewed.");
  }

  assertNotSelfApplication(user, adminUserId);

  const previousStatus = user.status;

  user.status = "REJECTED";
  user.application = {
    ...user.application,
    reviewedAt: new Date(),
    reviewedBy: new Types.ObjectId(adminUserId),
    rejectionReason: reason.trim(),
  };

  await user.save();

  await RefreshToken.updateMany(
    {
      user: user._id,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    }
  );

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminUserId),
    action: "APPLICATION_REJECTED",
    targetType: "User",
    targetId: user._id.toString(),
    previousStatus,
    newStatus: "REJECTED",
    reason: reason.trim(),
  });

  const template = notificationTemplates.applicationRejected(
    user.role,
    reason.trim()
  );
  await notifyUserById(user._id.toString(), template.subject, template.body, "accountUpdates", {
    type: "ACCOUNT",
    link: "/contact",
  });

  return toSummary(user);
}

export async function requestApplicationInformation(
  applicationId: string,
  adminUserId: string,
  message: string
): Promise<ApplicationSummary> {
  const user = await findPendingApplication(applicationId);

  if (!user) {
    throw new Error("Application not found or already reviewed.");
  }

  assertNotSelfApplication(user, adminUserId);

  user.application = {
    ...user.application,
    informationRequested: message.trim(),
    informationRequestedAt: new Date(),
  };

  await user.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminUserId),
    action: "APPLICATION_INFORMATION_REQUESTED",
    targetType: "User",
    targetId: user._id.toString(),
    newStatus: user.status,
    reason: message.trim(),
  });

  const template = notificationTemplates.informationRequested(message.trim());
  await notifyUserById(user._id.toString(), template.subject, template.body, "accountUpdates", {
    type: "VERIFICATION",
    link: user.role === "AGENT" ? "/dashboard/agent/verification" : "/dashboard/verification",
  });

  return toSummary(user);
}

export async function startReview(
  applicationId: string,
  adminUserId: string
): Promise<ApplicationSummary> {
  const user = await findPendingApplication(applicationId);

  if (!user) {
    throw new Error("Application not found or already reviewed.");
  }

  assertNotSelfApplication(user, adminUserId);

  const previousStatus = user.status;

  user.status = "UNDER_REVIEW";

  await user.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminUserId),
    action: "APPLICATION_UNDER_REVIEW",
    targetType: "User",
    targetId: user._id.toString(),
    previousStatus,
    newStatus: "UNDER_REVIEW",
  });

  return toSummary(user);
}

export async function updateReviewNotes(
  applicationId: string,
  adminUserId: string,
  notes: string
): Promise<ApplicationSummary> {
  const user = await findPendingApplication(applicationId);

  if (!user) {
    throw new Error("Application not found or already reviewed.");
  }

  assertNotSelfApplication(user, adminUserId);

  const trimmedNotes = notes.trim();

  user.application = {
    ...user.application,
    reviewNotes: trimmedNotes || undefined,
  };

  await user.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminUserId),
    action: "APPLICATION_REVIEW_NOTES_UPDATED",
    targetType: "User",
    targetId: user._id.toString(),
    newStatus: user.status,
    reason: trimmedNotes || undefined,
  });

  return toSummary(user);
}

export interface ApplicationHistoryEntry {
  id: string;
  action: string;
  targetType: string;
  previousStatus?: string;
  newStatus?: string;
  reason?: string;
  actorName?: string;
  createdAt: Date;
}

export async function getApplicationHistory(
  userId: string
): Promise<ApplicationHistoryEntry[]> {
  if (!Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid application identifier.");
  }

  const user = await User.findById(userId).select(
    "_id role application"
  );

  if (!user || (user.role !== "LANDLORD" && user.role !== "AGENT")) {
    throw new Error("Application not found.");
  }

  // Collect related verification record IDs so their audit entries are
  // included in the applicant's review history.
  const [identityVerification, documents, propertyVerifications] =
    await Promise.all([
      IdentityVerification.findOne({ user: user._id }).select("_id"),
      VerificationDocument.find({ user: user._id }).select("_id"),
      PropertyVerification.find({ applicant: user._id }).select("_id"),
    ]);

  const targetIds = [
    user._id.toString(),
    identityVerification?._id?.toString(),
    ...documents.map((doc) => doc._id.toString()),
    ...propertyVerifications.map((pv) => pv._id.toString()),
  ].filter((id): id is string => Boolean(id));

  const logs = await VerificationAuditLog.find({
    targetId: { $in: targetIds },
  })
    .populate("actor", "fullName")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return logs.map((log) => {
    const actor = log.actor as unknown as
      | { fullName?: string }
      | undefined;

    return {
      id: log._id.toString(),
      action: log.action,
      targetType: log.targetType,
      previousStatus: log.previousStatus,
      newStatus: log.newStatus,
      reason: log.reason,
      actorName: actor?.fullName,
      createdAt: log.createdAt,
    };
  });
}

export async function notifyNewApplication(
  user: UserDocument
): Promise<void> {
  await notifyAdmins(
    `New ${user.role.toLowerCase()} application`,
    `${user.fullName} (${user.email}) submitted a ${user.role.toLowerCase()} application requiring review.`
  );
}
