import { Router, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest } from "../../types/index.js";

const candidateRouter = Router();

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

      res.json({ success: true, data: profile });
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
      const { name, phone, bio, skills } = req.body;

      const dataToUpdate: any = {};
      if (name !== undefined) dataToUpdate.name = name;
      if (phone !== undefined) dataToUpdate.phone = phone;
      if (bio !== undefined) dataToUpdate.bio = bio;
      if (skills !== undefined) dataToUpdate.skills = typeof skills === "object" ? JSON.stringify(skills) : skills;

      const updated = await prisma.candidateProfile.update({
        where: { userId },
        data: dataToUpdate,
      });

      res.json({ success: true, data: updated, message: "Profile updated successfully" });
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
      res.json({ success: true, data: candidates });
    } catch (error) {
      console.error("[CandidateRouter] GET / error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

export default candidateRouter;
