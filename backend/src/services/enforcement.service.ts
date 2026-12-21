
import { Types } from "mongoose";

import Property from "../models/property.model";
import RefreshToken from "../models/refresh-token.model";
import User from "../models/user.model";
import VerificationAuditLog from "../models/verification-audit-log.model";
import {
  notifyAdmins,
  notifyUserById,
  notificationTemplates,
} from "./notification.service";

export async function suspendAccount(
  targetUserId: string,
  adminId: string,
  reason: string
): Promise<void> {
  if (!Types.ObjectId.isValid(targetUserId)) {
    throw new Error("Invalid user identifier.");
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    throw new Error("User not found.");
  }

  if (user.role === "SUPER_ADMIN") {
    throw new Error("Super admin accounts cannot be suspended here.");
  }

  const previousStatus = user.status;
  user.status = "SUSPENDED";
  await user.save();

  // Revoke every active session immediately.
  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: "ACCOUNT_SUSPENDED",
    targetType: "User",
    targetId: user._id.toString(),
    previousStatus,
    newStatus: "SUSPENDED",
    reason,
  });

  const template = notificationTemplates.accountSuspended(reason);
  await notifyUserById(user._id.toString(), template.subject, template.body, "securityAlerts", {
    type: "SECURITY",
    link: "/contact",
  });
}

export async function reactivateAccount(
  targetUserId: string,
  adminId: string
): Promise<void> {
  if (!Types.ObjectId.isValid(targetUserId)) {
    throw new Error("Invalid user identifier.");
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    throw new Error("User not found.");
  }

  if (user.status !== "SUSPENDED") {
    throw new Error("Only suspended accounts can be reactivated.");
  }

  user.status = "ACTIVE";
  await user.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: "ACCOUNT_REACTIVATED",
    targetType: "User",
    targetId: user._id.toString(),
    previousStatus: "SUSPENDED",
    newStatus: "ACTIVE",
  });

  const template = notificationTemplates.accountReactivated();
  await notifyUserById(user._id.toString(), template.subject, template.body, "securityAlerts", {
    type: "SECURITY",
    link: "/contact",
  });
}

export async function suspendProperty(
  propertyId: string,
  adminId: string,
  reason: string
): Promise<void> {
  if (!Types.ObjectId.isValid(propertyId)) {
    throw new Error("Invalid property identifier.");
  }

  const property = await Property.findById(propertyId);

  if (!property) {
    throw new Error("Property not found.");
  }

  const previousStatus = property.verificationStatus;
  property.verificationStatus = "SUSPENDED";
  await property.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: "PROPERTY_SUSPENDED",
    targetType: "Property",
    targetId: property._id.toString(),
    previousStatus,
    newStatus: "SUSPENDED",
    reason,
  });

  await notifyAdmins(
    "Property suspended",
    `Property "${property.title}" (${property._id.toString()}) was suspended. Reason: ${reason}`
  );
}
