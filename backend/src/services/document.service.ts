
import { Types } from "mongoose";

import VerificationDocument, {
  DocumentCategory,
  VerificationDocumentDocument,
} from "../models/verification-document.model";
import VerificationAuditLog from "../models/verification-audit-log.model";
import User from "../models/user.model";
import {
  createSignedDocumentUrl,
  deletePrivateDocument,
  storePrivateDocument,
} from "./document-storage.service";
import { detectMimeType, isAllowedDocument } from "../utils/file-signature";

export interface UploadedFileLike {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface PublicDocument {
  id: string;
  category: DocumentCategory;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  status: string;
  rejectionReason?: string;
  reviewedAt?: Date;
  createdAt: Date;
}

function toPublicDocument(doc: VerificationDocumentDocument): PublicDocument {
  return {
    id: doc._id.toString(),
    category: doc.category,
    originalFilename: doc.originalFilename,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    status: doc.status,
    rejectionReason: doc.rejectionReason,
    reviewedAt: doc.reviewedAt,
    createdAt: doc.createdAt,
  };
}

function assertValidObjectId(id: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw new Error("Invalid document identifier.");
  }

  return new Types.ObjectId(id);
}

export async function uploadVerificationDocument(
  userId: string,
  file: UploadedFileLike,
  category: DocumentCategory,
  applicationType?: "LANDLORD" | "AGENT"
): Promise<PublicDocument> {
  // Validate the real file signature — never trust the declared MIME type.
  if (!isAllowedDocument(file.buffer)) {
    throw new Error(
      "The uploaded file content is not a supported document type."
    );
  }

  const detectedMimeType = detectMimeType(file.buffer);

  if (!detectedMimeType) {
    throw new Error("Unable to verify the uploaded file type.");
  }

  // Malware scanning hook: when a scanner (e.g. ClamAV) is configured it can
  // be invoked here before storage. For now we fail closed only if an
  // explicit scanner is provided via env in future phases.

  const stored = await storePrivateDocument(file.buffer, detectedMimeType);

  try {
    const document = await VerificationDocument.create({
      user: new Types.ObjectId(userId),
      applicationType,
      category,
      storageProvider: "cloudinary",
      storageKey: stored.storageKey,
      originalFilename: file.originalname.slice(0, 255),
      mimeType: detectedMimeType,
      fileSize: file.size,
      format: stored.format,
      status: "UPLOADED",
    });

    return toPublicDocument(document);
  } catch (error) {
    // Roll back the remote object if the DB write fails.
    await deletePrivateDocument(stored.storageKey);
    throw error;
  }
}

export async function listMyDocuments(
  userId: string
): Promise<PublicDocument[]> {
  const documents = await VerificationDocument.find({
    user: new Types.ObjectId(userId),
  }).sort({ createdAt: -1 });

  return documents.map(toPublicDocument);
}

export async function getDocumentForOwner(
  userId: string,
  documentId: string
): Promise<VerificationDocumentDocument | null> {
  return VerificationDocument.findOne({
    _id: assertValidObjectId(documentId),
    user: new Types.ObjectId(userId),
  });
}

export async function deleteMyDocument(
  userId: string,
  documentId: string
): Promise<void> {
  const document = await getDocumentForOwner(userId, documentId);

  if (!document) {
    throw new Error("Document not found.");
  }

  await deletePrivateDocument(document.storageKey);
  await document.deleteOne();
}

export async function getDocumentById(
  documentId: string
): Promise<VerificationDocumentDocument | null> {
  return VerificationDocument.findById(assertValidObjectId(documentId));
}

// Records document access for audit purposes and returns a short-lived
// signed URL. Intended for SUPER_ADMIN reviewers only.
export async function getAdminDocumentAccessUrl(
  documentId: string,
  adminId: string
): Promise<{ url: string; document: PublicDocument }> {
  const document = await getDocumentById(documentId);

  if (!document) {
    throw new Error("Document not found.");
  }

  document.accessCount += 1;
  document.lastAccessedAt = new Date();
  await document.save();

  const url = createSignedDocumentUrl(document.storageKey, document.format);

  // Lightweight audit entry — no sensitive content stored.
  await VerificationAuditLog.create({
    actor: new Types.ObjectId(adminId),
    action: "DOCUMENT_ACCESSED",
    targetType: "VerificationDocument",
    targetId: document._id.toString(),
    metadata: { category: document.category },
  });

  return { url, document: toPublicDocument(document) };
}

export async function listUserDocumentsForAdmin(
  userId: string
): Promise<PublicDocument[]> {
  const user = await User.findById(assertValidObjectId(userId));

  if (!user) {
    throw new Error("User not found.");
  }

  const documents = await VerificationDocument.find({
    user: user._id,
  }).sort({ createdAt: -1 });

  return documents.map(toPublicDocument);
}
