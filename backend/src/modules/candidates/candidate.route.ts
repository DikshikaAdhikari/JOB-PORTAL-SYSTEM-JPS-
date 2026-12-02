import { Router, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { detectCvExtension, parseCvUpload } from "../../middleware/upload.middleware.js";
import { AuthenticatedRequest } from "../../types/index.js";
import { deleteCv, isCloudinaryConfigured, signedCvUrl, uploadCv } from "../../services/cloudinary.service.js";
 
const candidateRouter = Router();
 
/** The private Cloudinary id never leaves the server; clients only get a "hasResume" flag. */
function publicProfile<T extends { resumePublicId: string | null }>(profile: T) {
  const { resumePublicId, ...rest } = profile;
  return { ...rest, hasResume: Boolean(resumePublicId) };
}
 
// GET /api/candidates/me - Get own candidate profile with applications and saved jobs
candidateRouter.get(
  "/me",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const profile = await prisma.candidateProfile.findUnique({
        where: { userId },
        include: {
          user: { select: { id: true, email: true, role: true, status: true, createdAt: true } },
          applications: {
            include: {
              job: {
                include: {
                  company: { select: { id: true, name: true, location: true, website: true } },
                },
              },
            },
            orderBy: { appliedAt: "desc" },
          },
          savedJobs: {
            include: {
              job: {
                include: {
                  company: { select: { id: true, name: true, location: true, website: true } },
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
      });
 
      if (!profile) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }
 
      res.json({
        success: true,
        data: {
          ...publicProfile(profile),
          applications: profile.applications.map(({ resumePublicId, ...application }) => ({
            ...application,
            hasCv: Boolean(resumePublicId),
          })),
        },
      });
    } catch (error) {
      console.error("[CandidateRouter] GET /me error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);
 
// GET /api/candidates/saved-jobs - Candidate: get all saved jobs
candidateRouter.get(
  "/saved-jobs",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const candidate = await prisma.candidateProfile.findUnique({
        where: { userId },
      });
 
      if (!candidate) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }
 
      const saved = await prisma.savedJob.findMany({
        where: { candidateId: candidate.id },
        include: {
          job: {
            include: {
              company: { select: { id: true, name: true, location: true, website: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
 
      res.json({ success: true, data: saved });
    } catch (error) {
      console.error("[CandidateRouter] GET /saved-jobs error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);
 
// POST /api/candidates/saved-jobs/:jobId - Candidate: save or remove job
candidateRouter.post(
  "/saved-jobs/:jobId",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const jobId = req.params.jobId as string;
      const userId = req.user?.id as string;
 
      const candidate = await prisma.candidateProfile.findUnique({
        where: { userId },
      });
 
      if (!candidate) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }
 
      const existing = await prisma.savedJob.findUnique({
        where: { candidateId_jobId: { candidateId: candidate.id, jobId } },
      });
 
      if (existing) {
        await prisma.savedJob.delete({ where: { id: existing.id } });
        res.json({ success: true, isSaved: false, message: "Job removed from saved list" });
      } else {
        const saved = await prisma.savedJob.create({
          data: { candidateId: candidate.id, jobId },
        });
        res.json({ success: true, isSaved: true, message: "Job saved successfully", data: saved });
      }
    } catch (error) {
      console.error("[CandidateRouter] POST /saved-jobs/:jobId error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);
 
// PATCH /api/candidates/me - Update own profile
candidateRouter.patch(
  "/me",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const { name, phone, bio, skills } = (req.body ?? {}) as Record<string, unknown>;
 
      const dataToUpdate: { name?: string; phone?: string | null; bio?: string | null; skills?: string | null } = {};
 
      if (name !== undefined) {
        if (typeof name !== "string" || name.trim() === "" || name.trim().length > 100) {
          res.status(400).json({ success: false, message: "Name is required and must be 100 characters or fewer" });
          return;
        }
        dataToUpdate.name = name.trim();
      }
      if (phone !== undefined) {
        if (typeof phone !== "string" || phone.length > 30) {
          res.status(400).json({ success: false, message: "Phone must be 30 characters or fewer" });
          return;
        }
        dataToUpdate.phone = phone.trim() === "" ? null : phone.trim();
      }
      if (bio !== undefined) {
        if (typeof bio !== "string" || bio.length > 2000) {
          res.status(400).json({ success: false, message: "Bio must be 2000 characters or fewer" });
          return;
        }
        dataToUpdate.bio = bio.trim() === "" ? null : bio;
      }
      if (skills !== undefined) {
        const text = typeof skills === "string" ? skills : JSON.stringify(skills);
        if (text.length > 2000) {
          res.status(400).json({ success: false, message: "Skills are too long (2000 characters maximum)" });
          return;
        }
        dataToUpdate.skills = text;
      }
 
      const updated = await prisma.candidateProfile.update({
        where: { userId },
        data: dataToUpdate,
      });
 
      res.json({ success: true, data: publicProfile(updated), message: "Profile updated successfully" });
    } catch (error) {
      console.error("[CandidateRouter] PATCH /me error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);
 
// GET /api/candidates - Admin only: list all candidates
candidateRouter.get(
  "/",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("ADMIN")(req as AuthenticatedRequest, res, next),
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const candidates = await prisma.candidateProfile.findMany({
        include: {
          user: { select: { id: true, email: true, role: true, status: true, createdAt: true } },
          _count: { select: { applications: true, savedJobs: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      res.json({ success: true, data: candidates.map(publicProfile) });
    } catch (error) {
      console.error("[CandidateRouter] GET / error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);
 
// POST /api/candidates/me/resume - Candidate: upload / replace the default CV (multipart field "cv")
candidateRouter.post(
  "/me/resume",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  parseCvUpload,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, message: "Choose a PDF, DOC or DOCX file to upload." });
        return;
      }
      const extension = detectCvExtension(req.file.buffer);
      if (!extension) {
        res.status(400).json({ success: false, message: "The file is not a valid PDF, DOC or DOCX document." });
        return;
      }
      if (!isCloudinaryConfigured()) {
        res.status(503).json({ success: false, message: "CV upload is not configured on the server yet." });
        return;
      }
 
      const profile = await prisma.candidateProfile.findUnique({ where: { userId: req.user?.id as string } });
      if (!profile) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }
 
      const newPublicId = await uploadCv(req.file.buffer, profile.id, extension);
      const updated = await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: { resumePublicId: newPublicId, resumeName: req.file.originalname.slice(0, 150), resumeUpdatedAt: new Date() },
      });
 
      // Old CV is replaced. Applications keep their own snapshot only if they reference it, so do not delete
      // a file that an existing application still uses.
      if (profile.resumePublicId) {
        const stillUsed = await prisma.application.count({ where: { resumePublicId: profile.resumePublicId } });
        if (stillUsed === 0) await deleteCv(profile.resumePublicId);
      }
 
      res.json({ success: true, message: "CV uploaded successfully", data: publicProfile(updated) });
    } catch (error) {
      console.error("[CandidateRouter] POST /me/resume error:", error);
      res.status(500).json({ success: false, message: "Could not upload the CV. Please try again." });
    }
  }
);
 
// GET /api/candidates/me/resume - Candidate: signed link to own default CV
candidateRouter.get(
  "/me/resume",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const profile = await prisma.candidateProfile.findUnique({ where: { userId: req.user?.id as string } });
      if (!profile?.resumePublicId) {
        res.status(404).json({ success: false, message: "You have not uploaded a CV yet" });
        return;
      }
      if (!isCloudinaryConfigured()) {
        res.status(503).json({ success: false, message: "CV storage is not configured on the server" });
        return;
      }
      const host = req.get("host");
      const requestOrigin = host ? `${req.protocol}://${host}` : undefined;
      res.json({
        success: true,
        data: { url: signedCvUrl(profile.resumePublicId, requestOrigin), fileName: profile.resumeName ?? "cv" },
      });
    } catch (error) {
      console.error("[CandidateRouter] GET /me/resume error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);
 
// DELETE /api/candidates/me/resume - Candidate: remove the default CV
candidateRouter.delete(
  "/me/resume",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const profile = await prisma.candidateProfile.findUnique({ where: { userId: req.user?.id as string } });
      if (!profile?.resumePublicId) {
        res.status(404).json({ success: false, message: "You have not uploaded a CV yet" });
        return;
      }
      await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: { resumePublicId: null, resumeName: null, resumeUpdatedAt: null },
      });
      const stillUsed = await prisma.application.count({ where: { resumePublicId: profile.resumePublicId } });
      if (stillUsed === 0) await deleteCv(profile.resumePublicId);
      res.json({ success: true, message: "CV removed" });
    } catch (error) {
      console.error("[CandidateRouter] DELETE /me/resume error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);
 
export default candidateRouter;
 
