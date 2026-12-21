
import { Types } from "mongoose";

import FraudReport, {
  FraudReportCategory,
  FraudReportStatus,
} from "../models/fraud-report.model";
import Property from "../models/property.model";
import User from "../models/user.model";
import VerificationAuditLog from "../models/verification-audit-log.model";
import { notifyAdmins } from "./notification.service";

export interface CreateReportInput {
  category: FraudReportCategory;
  description: string;
  reportedUserId?: string;
  propertyId?: string;
  contactInfo?: string;
}

function toPublicReport(report: {
  _id: Types.ObjectId;
  category: FraudReportCategory;
  description: string;
  status: FraudReportStatus;
  reportedUser?: Types.ObjectId;
  property?: Types.ObjectId;
  resolutionNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: report._id.toString(),
    category: report.category,
    description: report.description,
    status: report.status,
    reportedUser: report.reportedUser?.toString(),
    property: report.property?.toString(),
    resolutionNotes: report.resolutionNotes,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
}

export async function createFraudReport(
  reporterId: string,
  input: CreateReportInput
): Promise<{ id: string }> {
  if (!input.reportedUserId && !input.propertyId) {
    throw new Error(
      "Please specify the account or property you are reporting."
    );
  }

  let reportedUser: Types.ObjectId | undefined;
  let property: Types.ObjectId | undefined;

  if (input.reportedUserId) {
    if (!Types.ObjectId.isValid(input.reportedUserId)) {
      throw new Error("Invalid reported account identifier.");
    }

    if (input.reportedUserId === reporterId) {
      throw new Error("You cannot report your own account.");
    }

    const target = await User.findById(input.reportedUserId).select("_id");

    if (!target) {
      throw new Error("The reported account was not found.");
    }

    reportedUser = target._id;
  }

  if (input.propertyId) {
    if (!Types.ObjectId.isValid(input.propertyId)) {
      throw new Error("Invalid property identifier.");
    }

    const target = await Property.findById(input.propertyId).select("_id");

    if (!target) {
      throw new Error("The reported property was not found.");
    }

    property = target._id;
  }

  const report = await FraudReport.create({
    reporter: new Types.ObjectId(reporterId),
    reportedUser,
    property,
    category: input.category,
    description: input.description.trim(),
    contactInfo: input.contactInfo?.trim(),
    status: "SUBMITTED",
  });

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(reporterId),
    action: "FRAUD_REPORT_SUBMITTED",
    targetType: "FraudReport",
    targetId: report._id.toString(),
    newStatus: "SUBMITTED",
    metadata: { category: input.category },
  });

  await notifyAdmins(
    "New fraud report",
    `A ${input.category.toLowerCase().replace(/_/g, " ")} report was submitted and requires review.`
  );

  return { id: report._id.toString() };
}

export async function listMyReports(reporterId: string) {
  const reports = await FraudReport.find({
    reporter: new Types.ObjectId(reporterId),
  }).sort({ createdAt: -1 });

  return reports.map(toPublicReport);
}

interface AdminReportShape {
  _id: Types.ObjectId;
  category: FraudReportCategory;
  description: string;
  status: FraudReportStatus;
  reporter: Types.ObjectId;
  reportedUser?: Types.ObjectId | { _id: Types.ObjectId; fullName?: string; email?: string };
  property?: Types.ObjectId | { _id: Types.ObjectId; title?: string };
  resolutionNotes?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

function toAdminReport(report: AdminReportShape) {
  const reportedUser = report.reportedUser as
    | { _id: Types.ObjectId; fullName?: string; email?: string }
    | undefined;
  const property = report.property as
    | { _id: Types.ObjectId; title?: string }
    | undefined;

  const reporter = report.reporter as unknown as
    | { _id: Types.ObjectId; fullName?: string; email?: string }
    | Types.ObjectId;
  const reporterId =
    reporter instanceof Types.ObjectId ? reporter : reporter._id;
  const reporterDoc = reporter instanceof Types.ObjectId ? undefined : reporter;

  return {
    ...toPublicReport({
      ...report,
      reportedUser: (reportedUser?._id ??
        report.reportedUser) as Types.ObjectId,
      property: (property?._id ?? report.property) as Types.ObjectId,
    }),
    reporter: reporterId.toString(),
    reporterName: reporterDoc?.fullName ?? reporterDoc?.email,
    reportedUserName: reportedUser?.fullName ?? reportedUser?.email,
    propertyTitle: property?.title,
    reviewedBy: report.reviewedBy?.toString(),
    reviewedAt: report.reviewedAt,
  };
}

const adminReportPopulate = [
  { path: "reporter", select: "fullName email" },
  { path: "reportedUser", select: "fullName email" },
  { path: "property", select: "title" },
];

export async function adminListReports(status?: string) {
  const filter: Record<string, unknown> = {};

  if (status) {
    filter.status = status;
  }

  const reports = await FraudReport.find(filter)
    .populate(adminReportPopulate)
    .sort({ createdAt: -1 });

  return reports.map(toAdminReport);
}

export async function adminGetReport(reportId: string) {
  if (!Types.ObjectId.isValid(reportId)) {
    throw new Error("Invalid report identifier.");
  }

  const report = await FraudReport.findById(reportId).populate(
    adminReportPopulate
  );

  if (!report) {
    throw new Error("Report not found.");
  }

  return toAdminReport(report);
}

export async function updateReportStatus(
  reportId: string,
  adminId: string,
  status: FraudReportStatus,
  resolutionNotes?: string
): Promise<void> {
  if (!Types.ObjectId.isValid(reportId)) {
    throw new Error("Invalid report identifier.");
  }

  const report = await FraudReport.findById(reportId);

  if (!report) {
    throw new Error("Report not found.");
  }

  const previousStatus = report.status;
  report.status = status;
  report.reviewedBy = new Types.ObjectId(adminId);
  report.reviewedAt = new Date();

  if (resolutionNotes) {
    report.resolutionNotes = resolutionNotes.trim();
  }

  await report.save();

  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: `FRAUD_REPORT_${status}`,
    targetType: "FraudReport",
    targetId: report._id.toString(),
    previousStatus,
    newStatus: status,
    reason: resolutionNotes,
  });
}
