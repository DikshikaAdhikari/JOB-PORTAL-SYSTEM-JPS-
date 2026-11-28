import { Router, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest, ApplicationStatus } from "../../types/index.js";

const applicationRouter = Router();

const VALID_APPLICATION_STATUSES: ApplicationStatus[] = ["PENDING", "SHORTLISTED", "REJECTED"];

const isApplicationStatus = (value: unknown): value is ApplicationStatus =>
  typeof value === "string" && (VALID_APPLICATION_STATUSES as string[]).includes(value);

// POST /api/applications - Candidate: apply for a job
applicationRouter.post(
  "/",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
     
           const { jobId } = (req.body ?? {}) as { jobId?: unknown };

      if (typeof jobId !== "string" || jobId.trim() === "" || jobId.length > 64) {
        res.status(400).json({ success: false, message: "A valid jobId is required" });
        return;
      }
      const candidateProfile = await prisma.candidateProfile.findUnique({ where: { userId } });
      if (!candidateProfile) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }

      const job = await prisma.job.findUnique({ where: { id: jobId } });
      if (!job || job.status !== "OPEN") {
        res.status(404).json({ success: false, message: "Job not found or not open for applications" });
        return;
      }

      // Check duplicate application
      const existing = await prisma.application.findUnique({
        where: { candidateId_jobId: { candidateId: candidateProfile.id, jobId } },
      });
      if (existing) {
        res.status(409).json({ success: false, message: "You have already applied to this job" });
        return;
      }

      const application = await prisma.application.create({
        data: {
          candidateId: candidateProfile.id,
          jobId,
          status: "PENDING",
        },
      });

      res.status(201).json({ success: true, data: application });
    } catch (error) {
            // Two simultaneous clicks can both pass the duplicate check; the database unique key catches the second one.
      if ((error as { code?: string } | null)?.code === "P2002") {
        res.status(409).json({ success: false, message: "You have already applied to this job" });
        return;
      }
      console.error("[ApplicationRouter] POST / error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/applications/me - Candidate: get own applications
applicationRouter.get(
  "/me",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const candidateProfile = await prisma.candidateProfile.findUnique({ where: { userId } });
      if (!candidateProfile) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }

      const applications = await prisma.application.findMany({
        where: { candidateId: candidateProfile.id },
        include: { job: { include: { company: true } } },
        orderBy: { appliedAt: "desc" },
      });

      res.json({ success: true, data: applications });
    } catch (error) {
      console.error("[ApplicationRouter] GET /me error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/applications/job/:jobId - Recruiter: get applications for a job
applicationRouter.get(
  "/job/:jobId",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const jobId = req.params.jobId as string;

      if (req.user?.role === "RECRUITER") {
        const userId = req.user.id;
        const profile = await prisma.recruiterProfile.findUnique({ where: { userId }, include: { company: true } });
        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job || job.companyId !== profile?.company?.id) {
          res.status(403).json({ success: false, message: "Forbidden: not your job" });
          return;
        }
      }

      const applications = await prisma.application.findMany({
        where: { jobId },
        include: {
          candidate: {
            select: {
              id: true,
              name: true,
              phone: true,
              bio: true,
              skills: true,
              user: { select: { email: true } },
            },
          },
        },
        orderBy: { appliedAt: "desc" },
      });

      res.json({ success: true, data: applications });
    } catch (error) {
      console.error("[ApplicationRouter] GET /job/:jobId error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/applications/all - Admin only: get all applications across all jobs
applicationRouter.get(
  "/all",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("ADMIN")(req as AuthenticatedRequest, res, next),
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const applications = await prisma.application.findMany({
        include: {
          candidate: { select: { id: true, name: true, phone: true, skills: true, user: { select: { email: true } } } },
          job: { include: { company: { select: { id: true, name: true } } } },
        },
        orderBy: { appliedAt: "desc" },
      });

      res.json({ success: true, data: applications });
    } catch (error) {
      console.error("[ApplicationRouter] GET /all error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// PATCH /api/applications/:id/status - Recruiter (own company's jobs only) or Admin: update application status
applicationRouter.patch(
  "/:id/status",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const { status } = (req.body ?? {}) as { status?: unknown };

      if (!isApplicationStatus(status)) {
        res.status(400).json({ success: false, message: "status must be PENDING, SHORTLISTED, or REJECTED" });
        return;
      }

      const application = await prisma.application.findUnique({
        where: { id },
        select: { id: true, job: { select: { companyId: true } } },
      });

      if (!application) {
        res.status(404).json({ success: false, message: "Application not found" });
        return;
      }

      // Ownership check: a recruiter may only update applications for jobs of their own company.
      // Admins are allowed to update any application.
      if (req.user?.role === "RECRUITER") {
        const profile = await prisma.recruiterProfile.findUnique({
          where: { userId: req.user.id },
          select: { company: { select: { id: true } } },
        });

        if (!profile?.company || profile.company.id !== application.job.companyId) {
          res.status(403).json({ success: false, message: "Forbidden: not your job's application" });
          return;
        }
      }

      const updated = await prisma.application.update({
        where: { id },
        data: { status },
      });

      res.json({ success: true, data: updated });
    } catch (error) {
      console.error("[ApplicationRouter] PATCH /:id/status error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

export default applicationRouter;