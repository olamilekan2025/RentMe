
import { Request, Response } from "express";
import { z } from "zod";

import { DOCUMENT_CATEGORIES } from "../models/verification-document.model";
import {
  deleteMyDocument,
  getAdminDocumentAccessUrl,
  listMyDocuments,
  uploadVerificationDocument,
} from "../services/document.service";

const uploadSchema = z.object({
  category: z.enum(DOCUMENT_CATEGORIES),
  applicationType: z.enum(["LANDLORD", "AGENT"]).optional(),
});

function authUserId(res: Response): string | null {
  const user = res.locals.authUser as { id: string } | undefined;
  return user?.id ?? null;
}

// POST /api/v1/verification/documents
export async function uploadDocument(
  req: Request,
  res: Response
): Promise<void> {
  const userId = authUserId(res);

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  const file = req.file;

  if (!file) {
    res.status(400).json({
      success: false,
      message: "Please attach a document file.",
    });
    return;
  }

  const validation = uploadSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: "Please check the submitted information.",
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  try {
    const document = await uploadVerificationDocument(
      userId,
      {
        buffer: file.buffer,
        mimetype: file.mimetype,
        originalname: file.originalname,
        size: file.size,
      },
      validation.data.category,
      validation.data.applicationType
    );

    res.status(201).json({
      success: true,
      message: "Document uploaded successfully.",
      data: { document },
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Document upload error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to upload the document. Please try again.",
    });
  }
}

// GET /api/v1/verification/documents/me
export async function listDocuments(
  _req: Request,
  res: Response
): Promise<void> {
  const userId = authUserId(res);

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  try {
    const documents = await listMyDocuments(userId);

    res.status(200).json({
      success: true,
      message: "Documents retrieved successfully.",
      data: { documents },
    });
  } catch (error) {
    console.error("List documents error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your documents.",
    });
  }
}

// DELETE /api/v1/verification/documents/:id
export async function deleteDocument(
  req: Request,
  res: Response
): Promise<void> {
  const userId = authUserId(res);

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  try {
    await deleteMyDocument(userId, String(req.params.id));

    res.status(200).json({
      success: true,
      message: "Document deleted successfully.",
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Delete document error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete the document. Please try again.",
    });
  }
}

// GET /api/v1/admin/documents/:id/access-url  (SUPER_ADMIN only)
export async function getDocumentAccessUrl(
  req: Request,
  res: Response
): Promise<void> {
  const adminId = authUserId(res);

  if (!adminId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  try {
    const result = await getAdminDocumentAccessUrl(
      String(req.params.id),
      adminId
    );

    res.status(200).json({
      success: true,
      message: "Document access URL generated.",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Document access error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to generate document access.",
    });
  }
}
