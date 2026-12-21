
import { v2 as cloudinary } from "cloudinary";
import { randomBytes } from "crypto";

const SIGNED_URL_TTL_SECONDS = 5 * 60; // 5 minutes

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export function isDocumentStorageConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export interface StoredDocument {
  storageKey: string;
  format?: string;
}

// Uploads to a private Cloudinary folder using "authenticated" delivery,
// which requires a signed URL for every download. The public_id is a
// random value — the original filename is never used as the storage key.
export async function storePrivateDocument(
  buffer: Buffer,
  mimeType: string,
  folder = "verification"
): Promise<StoredDocument> {
  const safeFolder = folder.replace(/[^a-z0-9-]/gi, "");
  if (!safeFolder) {
    throw new Error("Invalid storage folder.");
  }

  if (!isDocumentStorageConfigured()) {
    throw new Error(
      "Document storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  const publicId = `rentme-osun/${safeFolder}/${randomBytes(24).toString("hex")}`;

  const result = await new Promise<{
    public_id: string;
    format?: string;
  }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: "auto",
        type: "authenticated",
        folder: `rentme-osun/${safeFolder}`,
        allowed_formats: ["jpg", "jpeg", "png", "webp", "pdf"],
        context: { source: "rentme-osun-private-document" },
      },
      (error, uploaded) => {
        if (error || !uploaded) {
          reject(error ?? new Error("Document upload failed."));
          return;
        }

        resolve({
          public_id: uploaded.public_id,
          format: uploaded.format,
        });
      }
    );

    stream.end(buffer);
  });

  void mimeType;

  return {
    storageKey: result.public_id,
    format: result.format,
  };
}

// Uploads a public property image. Unlike verification documents, listing
// photos are meant for the public marketplace, so they use Cloudinary's
// default "upload" delivery type and return a permanent secure URL.
export async function storePublicPropertyImage(
  buffer: Buffer
): Promise<string> {
  if (!isDocumentStorageConfigured()) {
    throw new Error(
      "Image storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  const publicId = `rentme-osun/properties/${randomBytes(24).toString("hex")}`;

  const result = await new Promise<{
    secure_url: string;
  }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: "image",
        type: "upload",
        folder: "rentme-osun/properties",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        context: { source: "rentme-osun-listing" },
      },
      (error, uploaded) => {
        if (error || !uploaded?.secure_url) {
          reject(error ?? new Error("Image upload failed."));
          return;
        }

        resolve({ secure_url: uploaded.secure_url });
      }
    );

    stream.end(buffer);
  });

  return result.secure_url;
}

// Generates a short-lived signed URL. Only call this for authorised
// administrators or the document owner through an access-controlled route.
export function createSignedDocumentUrl(
  storageKey: string,
  format?: string
): string {
  if (!isDocumentStorageConfigured()) {
    throw new Error("Document storage is not configured.");
  }

  const expiresAt = Math.floor(Date.now() / 1000) + SIGNED_URL_TTL_SECONDS;

  return cloudinary.url(storageKey, {
    resource_type: "auto",
    type: "authenticated",
    sign_url: true,
    secure: true,
    expires_at: expiresAt,
    ...(format ? { format } : {}),
  });
}

export async function deletePrivateDocument(storageKey: string): Promise<void> {
  if (!isDocumentStorageConfigured()) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(storageKey, {
      resource_type: "auto",
      type: "authenticated",
      invalidate: true,
    });
  } catch (error) {
    // Log but do not fail the request if remote deletion fails; the DB
    // record is the source of truth for access control.
    console.error("Failed to delete private document:", error);
  }
}
