
import { Types } from "mongoose";

import FraudReport from "../models/fraud-report.model";
import IdentityVerification from "../models/identity-verification.model";
import Property from "../models/property.model";
import PropertyVerification from "../models/property-verification.model";
import User from "../models/user.model";
import VerificationAuditLog from "../models/verification-audit-log.model";
import VerificationDocument from "../models/verification-document.model";
import {
  notifyUserById,
  notificationTemplates,
} from "./notification.service";

export async function getVerificationQueue() {
  const [
    pendingApplications,
    identityVerifications,
    propertyVerifications,
    openReports,
  ] = await Promise.all([
    User.find({
      role: { $in: ["LANDLORD", "AGENT"] },
      status: "PENDING",
    })
      .select("fullName email phone role status createdAt application")
      .sort({ createdAt: 1 }),
    IdentityVerification.find({
      status: { $in: ["PENDING", "UNDER_REVIEW"] },
    }).sort({ createdAt: 1 }),
    PropertyVerification.find({
      status: { $in: ["PENDING", "UNDER_REVIEW"] },
    }).sort({ createdAt: 1 }),
    FraudReport.find({
      status: { $in: ["SUBMITTED", "UNDER_INVESTIGATION", "ACTION_REQUIRED"] },
    }).sort({ createdAt: 1 }),
  ]);

  return {
    pendingApplications: pendingApplications.map((u) => ({
      id: u._id.toString(),
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
      submittedAt: u.application?.submittedAt ?? u.createdAt,
      application: u.application,
    })),
    identityVerifications: identityVerifications.map((iv) => ({
      id: iv._id.toString(),
      user: iv.user.toString(),
      provider: iv.provider,
      providerReference: iv.providerReference,
      status: iv.status,
      idType: iv.idType,
      createdAt: iv.createdAt,
    })),
    propertyVerifications: propertyVerifications.map((pv) => ({
      id: pv._id.toString(),
      property: pv.property.toString(),
      applicant: pv.applicant.toString(),
      ownershipType: pv.ownershipType,
      status: pv.status,
      createdAt: pv.createdAt,
    })),
    openReports: openReports.map((r) => ({
      id: r._id.toString(),
      reporter: r.reporter.toString(),
      reportedUser: r.reportedUser?.toString(),
      property: r.property?.toString(),
      category: r.category,
      status: r.status,
      createdAt: r.createdAt,
    })),
  };
}

export async function getApplicationDetail(userId: string) {
  if (!Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user identifier.");
  }

  const user = await User.findById(userId).populate(
    "application.reviewedBy",
    "fullName"
  );

  if (!user || (user.role !== "LANDLORD" && user.role !== "AGENT")) {
    throw new Error("Application not found.");
  }

  const [documents, identityVerification, propertyVerifications] =
    await Promise.all([
      VerificationDocument.find({ user: user._id }).sort({
        createdAt: -1,
      }),
      IdentityVerification.findOne({ user: user._id }),
      PropertyVerification.find({ applicant: user._id }).sort({
        createdAt: -1,
      }),
    ]);

  return {
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      application: user.application,
      createdAt: user.createdAt,
    },
    documents: documents.map((doc) => ({
      id: doc._id.toString(),
      category: doc.category,
      originalFilename: doc.originalFilename,
      mimeType: doc.mimeType,
      fileSize: doc.fileSize,
      status: doc.status,
      rejectionReason: doc.rejectionReason,
      createdAt: doc.createdAt,
    })),
    identityVerification: identityVerification
      ? {
          id: identityVerification._id.toString(),
          provider: identityVerification.provider,
          providerReference: identityVerification.providerReference,
          status: identityVerification.status,
          idType: identityVerification.idType,
          verifiedAt: identityVerification.verifiedAt,
          expiresAt: identityVerification.expiresAt,
          failureReason: identityVerification.failureReason,
          reviewNotes: identityVerification.reviewNotes,
        }
      : null,
    propertyVerifications: propertyVerifications.map((pv) => ({
      id: pv._id.toString(),
      property: pv.property.toString(),
      ownershipType: pv.ownershipType,
      status: pv.status,
      rejectionReason: pv.rejectionReason,
      reviewNotes: pv.reviewNotes,
      verifiedAt: pv.verifiedAt,
      createdAt: pv.createdAt,
    })),
  };
}

export async function updateIdentityVerificationStatus(
  verificationId: string,
  adminId: string,
  status: "VERIFIED" | "REJECTED",
  notes?: string
): Promise<void> {
  if (!Types.ObjectId.isValid(verificationId)) {
    throw new Error("Invalid verification identifier.");
  }

  const verification = await IdentityVerification.findById(verificationId);

  if (!verification) {
    throw new Error("Identity verification not found.");
  }

  const previousStatus = verification.status;
  verification.status = status;
  verification.reviewedBy = new Types.ObjectId(adminId);
  verification.reviewNotes = notes?.trim();
  verification.verifiedAt = status === "VERIFIED" ? new Date() : undefined;
  verification.failureReason =
    status === "REJECTED" ? notes?.trim() : undefined;

  await verification.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: `IDENTITY_VERIFICATION_${status}`,
    targetType: "IdentityVerification",
    targetId: verification._id.toString(),
    previousStatus,
    newStatus: status,
    reason: notes,
  });

  const template =
    status === "VERIFIED"
      ? notificationTemplates.identityVerified()
      : notificationTemplates.identityRejected(notes);

  const targetUser = await User.findById(verification.user)
    .select("role")
    .lean();

  await notifyUserById(
    verification.user.toString(),
    template.subject,
    template.body,
    "verificationUpdates",
    {
      type: "VERIFICATION",
      link:
        targetUser?.role === "AGENT"
          ? "/dashboard/agent/verification"
          : "/dashboard/verification",
    }
  );
}

export async function updatePropertyVerificationStatus(
  verificationId: string,
  adminId: string,
  status: "VERIFIED" | "REJECTED" | "SUSPENDED" | "UNDER_REVIEW",
  notes?: string
): Promise<void> {
  if (!Types.ObjectId.isValid(verificationId)) {
    throw new Error("Invalid verification identifier.");
  }

  const verification = await PropertyVerification.findById(verificationId);

  if (!verification) {
    throw new Error("Property verification not found.");
  }

  const previousStatus = verification.status;
  verification.status = status;
  verification.reviewedBy = new Types.ObjectId(adminId);
  verification.reviewNotes = notes?.trim();

  if (status === "VERIFIED") {
    verification.verifiedAt = new Date();
    verification.rejectionReason = undefined;
  } else if (status === "REJECTED") {
    verification.rejectionReason = notes?.trim();
  }

  await verification.save();

  // Keep the public property badge in sync — only VERIFIED properties
  // may display the verified badge.
  const propertyStatusMap: Record<string, string> = {
    VERIFIED: "VERIFIED",
    REJECTED: "REJECTED",
    SUSPENDED: "SUSPENDED",
    UNDER_REVIEW: "UNDER_REVIEW",
  };

  await Property.findByIdAndUpdate(verification.property, {
    verificationStatus: propertyStatusMap[status] ?? "PENDING",
    verifiedAt: status === "VERIFIED" ? new Date() : undefined,
    verifiedBy:
      status === "VERIFIED" ? new Types.ObjectId(adminId) : undefined,
  });

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: `PROPERTY_VERIFICATION_${status}`,
    targetType: "PropertyVerification",
    targetId: verification._id.toString(),
    previousStatus,
    newStatus: status,
    reason: notes,
    metadata: { propertyId: verification.property.toString() },
  });
}

export async function updateDocumentStatus(
  documentId: string,
  adminId: string,
  status: "ACCEPTED" | "REJECTED" | "UNDER_REVIEW",
  rejectionReason?: string
): Promise<void> {
  if (!Types.ObjectId.isValid(documentId)) {
    throw new Error("Invalid document identifier.");
  }

  const document = await VerificationDocument.findById(documentId);

  if (!document) {
    throw new Error("Document not found.");
  }

  const previousStatus = document.status;
  document.status = status;
  document.reviewedBy = new Types.ObjectId(adminId);
  document.reviewedAt = new Date();
  document.rejectionReason =
    status === "REJECTED" ? rejectionReason?.trim() : undefined;

  await document.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: `DOCUMENT_${status}`,
    targetType: "VerificationDocument",
    targetId: document._id.toString(),
    previousStatus,
    newStatus: status,
    reason: rejectionReason,
    metadata: { category: document.category },
  });
}
