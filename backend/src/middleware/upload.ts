
import multer from "multer";
import { Request, Response, NextFunction } from "express";

import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
} from "../utils/file-signature";

const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_DOCUMENT_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const mimeType = file.mimetype.toLowerCase();

    if (
      (ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(mimeType)
    ) {
      callback(null, true);
      return;
    }

    callback(
      new Error(
        "Unsupported file type. Upload a JPG, PNG, WEBP image or a PDF."
      )
    );
  },
});

export function handleDocumentUpload(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  upload.single("file")(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
          success: false,
          message: "File is too large. Maximum size is 10 MB.",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: "File upload failed. Please try again.",
      });
      return;
    }

    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  });
}

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const mimeType = file.mimetype.toLowerCase();

    if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)) {
      callback(null, true);
      return;
    }

    callback(
      new Error("Unsupported image type. Upload a JPG, PNG or WEBP image.")
    );
  },
});

export function handlePropertyImageUpload(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  imageUpload.single("file")(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
          success: false,
          message: "Image is too large. Maximum size is 5 MB.",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: "Image upload failed. Please try again.",
      });
      return;
    }

    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  });
}
