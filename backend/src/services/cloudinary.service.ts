import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";
import { env } from "../config/env.js";

// Check if genuine Cloudinary credentials have been provided
export const isCloudinaryLive = (): boolean =>
  Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

// Returns true if configured (either via Cloudinary credentials or local storage fallback)
export const isCloudinaryConfigured = (): boolean => true;

// Ensure local uploads directory exists for fallback
const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), "uploads", "cvs");
if (!fs.existsSync(LOCAL_UPLOADS_DIR)) {
  fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
}

let isCloudinaryInitialized = false;
function initCloudinary(): void {
  if (isCloudinaryLive() && !isCloudinaryInitialized) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    isCloudinaryInitialized = true;
  }
}

/**
 * Uploads a candidate CV buffer either to Cloudinary (if credentials exist)
 * or to local filesystem storage with a unique public identifier.
 */
export async function uploadCv(
  buffer: Buffer,
  ownerId: string,
  extension: "pdf" | "doc" | "docx"
): Promise<string> {
  if (isCloudinaryLive()) {
    initCloudinary();
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "jps_cvs",
          resource_type: "raw",
          public_id: `${ownerId}_${Date.now()}.${extension}`,
        },
        (error, result) => {
          if (error || !result) {
            console.error("[Cloudinary] Upload failed, falling back to local storage:", error);
            // Fallback to local storage if Cloudinary fails
            const localId = saveLocally(buffer, ownerId, extension);
            resolve(localId);
          } else {
            resolve(result.public_id);
          }
        }
      );
      uploadStream.end(buffer);
    });
  }

  // Local fallback storage
  return saveLocally(buffer, ownerId, extension);
}

function saveLocally(buffer: Buffer, ownerId: string, extension: "pdf" | "doc" | "docx"): string {
  const filename = `local_${ownerId}_${Date.now()}.${extension}`;
  const filePath = path.join(LOCAL_UPLOADS_DIR, filename);
  fs.writeFileSync(filePath, buffer);
  return filename;
}

/**
 * Returns a signed or directly accessible download URL for the CV.
 */
export function signedCvUrl(publicId: string, requestOrigin?: string): string {
  if (!publicId) return "";

  const fallbackOrigin = (requestOrigin || env.PUBLIC_URL || `http://localhost:${env.PORT || 5000}`).replace(/\/+$/, "");

  if (publicId.startsWith("local_")) {
    return `${fallbackOrigin}/api/cv/download/${encodeURIComponent(publicId)}`;
  }

  if (isCloudinaryLive()) {
    initCloudinary();
    try {
      return cloudinary.url(publicId, {
        resource_type: "raw",
        secure: true,
        sign_url: true,
        expires_at: Math.floor(Date.now() / 1000) + 3600, // 1 hour
      });
    } catch {
      return cloudinary.url(publicId, {
        resource_type: "raw",
        secure: true,
      });
    }
  }

  return `${fallbackOrigin}/api/cv/download/${encodeURIComponent(publicId)}`;
}

/**
 * Deletes a CV from Cloudinary or local storage.
 */
export async function deleteCv(publicId: string): Promise<void> {
  if (!publicId) return;

  if (publicId.startsWith("local_")) {
    try {
      const filePath = path.join(LOCAL_UPLOADS_DIR, publicId);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {
      console.error("[CV Service] Failed to delete local CV:", err);
    }
    return;
  }

  if (isCloudinaryLive()) {
    initCloudinary();
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
    } catch (err) {
      console.error("[Cloudinary] Failed to destroy CV asset:", err);
    }
  }
}

/**
 * Retrieves the local file path for fallback downloads, searching both
 * direct and parent/sub-folder paths depending on the process working directory.
 */
export function getLocalCvPath(publicId: string): string | null {
  const safeName = path.basename(publicId);
  const candidatePaths = [
    path.join(LOCAL_UPLOADS_DIR, safeName),
    path.resolve(process.cwd(), "backend", "uploads", "cvs", safeName),
    path.resolve(process.cwd(), "..", "uploads", "cvs", safeName),
  ];

  for (const candidate of candidatePaths) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}
