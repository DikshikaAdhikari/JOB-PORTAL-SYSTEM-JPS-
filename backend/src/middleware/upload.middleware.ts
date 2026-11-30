import multer from "multer";
import type { NextFunction, Request, Response } from "express";

export const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CV_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (ALLOWED_MIME[file.mimetype]) {
      callback(null, true);
      return;
    }
    callback(new Error("INVALID_CV_TYPE"));
  },
});

/** Checks the real file signature, because the client-supplied mimetype can be faked. */
export function detectCvExtension(buffer: Buffer): "pdf" | "doc" | "docx" | null {
  if (buffer.length < 8) return null;
  if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buffer[0] === 0x50 && buffer[1] === 0x4b) return "docx"; // ZIP container (docx)
  if (buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) return "doc"; // OLE2 (doc)
  return null;
}

/** Parses an optional multipart field called "cv" and turns upload problems into clean JSON errors. */
export const parseCvUpload = (req: Request, res: Response, next: NextFunction): void => {
  upload.single("cv")(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ success: false, message: "CV is too large. Maximum size is 5 MB." });
      return;
    }
    if (error instanceof Error && error.message === "INVALID_CV_TYPE") {
      res.status(400).json({ success: false, message: "CV must be a PDF, DOC or DOCX file." });
      return;
    }
    console.error("[Upload] Unexpected upload error:", error);
    res.status(400).json({ success: false, message: "Could not read the uploaded file." });
  });
};