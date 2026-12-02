import { Router, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { detectCvExtension, parseCvUpload } from "../../middleware/upload.middleware.js";
import { AuthenticatedRequest, ApplicationStatus } from "../../types/index.js";
import { deleteCv, isCloudinaryConfigured, signedCvUrl, uploadCv } from "../../services/cloudinary.service.js";
import { notifyUser } from "../../services/notification.service.js";

const applicationRouter = Router();

const VALID_APPLICATION_STATUSES: ApplicationStatus[] = ["PENDING", "REVIEWED", "SHORTLISTED", "ACCEPTED", "REJECTED"];

const isApplicationStatus = (value: unknown): value is ApplicationStatus =>
  typeof value === "string" && (VALID_APPLICATION_STATUSES as string[]).includes(value);

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  PENDING: "Pending",
  REVIEWED: "Reviewed",
  SHORTLISTED: "Shortlisted",
  ACCEPTED: "Accepted",
  REJECTED: "Not selected",
};

/** Never send the private Cloudinary id to a browser; send a simple "hasCv" flag instead. */
function shape<T extends { resumePublicId?: string | null }>(application: T) {
  const { resumePublicId, ...rest } = application;
  return { ...rest, hasCv: Boolean(resumePublicId) };
}

async function recruiterCompanyId(userId: string): Promise<string | null> {
  const profile = await prisma.recruiterProfile.findUnique({
    where: { userId },
    select: { company: { select: { id: true } } },
  });
  return profile?.company?.id ?? null;
}

const candidateSelect = {
  id: true,
  name: true,
  phone: true,
  bio: true,
  skills: true,
  user: { select: { email: true } },
} as const;

// POST /api/applications - Candidate: apply for a job (multipart/form-data with optional "cv" file, or JSON)
applicationRouter.post(
  "/",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  parseCvUpload,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    let uploadedPublicId: string | null = null;
    try {
      const userId = req.user?.id as string;
      const body = (req.body ?? {}) as { jobId?: unknown; coverLetter?: unknown };
      const jobId = body.jobId;

      if (typeof jobId !== "string" || jobId.trim() === "" || jobId.length > 64) {
        res.status(400).json({ success: false, message: "A valid jobId is required" });
        return;
      }

      let coverLetter: string | null = null;
      if (body.coverLetter !== undefined && body.coverLetter !== null && body.coverLetter !== "") {
        if (typeof body.coverLetter !== "string") {
          res.status(400).json({ success: false, message: "coverLetter must be text" });
          return;
        }
        coverLetter = body.coverLetter.trim();
        if (coverLetter.length > 3000) {
          res.status(400).json({ success: false, message: "Cover letter must be 3000 characters or fewer" });
          return;
        }
        if (coverLetter === "") coverLetter = null;
      }

      const candidateProfile = await prisma.candidateProfile.findUnique({ where: { userId } });
      if (!candidateProfile) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }

      const job = await prisma.job.findUnique({
        where: { id: jobId },
        include: { company: { include: { recruiter: { include: { user: { select: { id: true, email: true } } } } } } },
      });
      if (!job || job.status !== "OPEN") {
        res.status(404).json({ success: false, message: "Job not found or not open for applications" });
        return;
      }

      const existing = await prisma.application.findUnique({
        where: { candidateId_jobId: { candidateId: candidateProfile.id, jobId } },
      });
      if (existing) {
        res.status(409).json({ success: false, message: "You have already applied to this job" });
        return;
      }

      // Decide which CV goes with this application: a file sent now, otherwise the profile CV.
      let resumePublicId: string | null = candidateProfile.resumePublicId;
      let resumeName: string | null = candidateProfile.resumeName;

      if (req.file) {
        const extension = detectCvExtension(req.file.buffer);
        if (!extension) {
          res.status(400).json({ success: false, message: "The file is not a valid PDF, DOC or DOCX document." });
          return;
        }
        if (!isCloudinaryConfigured()) {
          res.status(503).json({ success: false, message: "CV upload is not configured on the server yet." });
          return;
        }
        uploadedPublicId = await uploadCv(req.file.buffer, candidateProfile.id, extension);
        resumePublicId = uploadedPublicId;
        resumeName = req.file.originalname.slice(0, 150);
      }

      if (!resumePublicId) {
        res.status(400).json({
          success: false,
          message: "Please upload a CV (PDF, DOC or DOCX) or save one in your profile before applying.",
        });
        return;
      }

      const application = await prisma.application.create({
        data: {
          candidateId: candidateProfile.id,
          jobId,
          status: "PENDING",
          coverLetter,
          resumePublicId,
          resumeName,
        },
      });

      // Tell the employer (in-app + email). Never blocks or fails the application.
      const recruiterUser = job.company.recruiter.user;
      void notifyUser({
        userId: recruiterUser.id,
        type: "NEW_APPLICATION",
        title: "New application received",
        message: `${candidateProfile.name} applied for "${job.title}".`,
        link: "recruiter-dashboard",
        email: recruiterUser.email,
      });

      res.status(201).json({
        success: true,
        message: "Application submitted successfully",
        data: shape(application),
      });
    } catch (error) {
      // The upload happened but the application could not be saved: do not leave an orphan CV behind.
      if (uploadedPublicId) await deleteCv(uploadedPublicId);

      // Two simultaneous clicks can both pass the duplicate check; the database unique key catches the second one.
      if ((error as { code?: string } | null)?.code === "P2002") {
        res.status(409).json({ success: false, message: "You have already applied to this job" });
        return;
      }
      console.error("[ApplicationRouter] POST / error:", error);
      res.status(500).json({ success: false, message: "Could not submit the application. Please try again." });
    }
  }
);

// GET /api/applications/me - Candidate: own application history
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

      res.json({ success: true, data: applications.map(shape) });
    } catch (error) {
      console.error("[ApplicationRouter] GET /me error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/applications/job/:jobId - Recruiter (own job) / Admin: applications for a job
applicationRouter.get(
  "/job/:jobId",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const jobId = req.params.jobId as string;

      if (req.user?.role === "RECRUITER") {
        const companyId = await recruiterCompanyId(req.user.id);
        const job = await prisma.job.findUnique({ where: { id: jobId }, select: { companyId: true } });
        if (!job || !companyId || job.companyId !== companyId) {
          res.status(403).json({ success: false, message: "Forbidden: not your job" });
          return;
        }
      }

      const applications = await prisma.application.findMany({
        where: { jobId },
        include: { candidate: { select: candidateSelect } },
        orderBy: { appliedAt: "desc" },
      });

      res.json({ success: true, data: applications.map(shape) });
    } catch (error) {
      console.error("[ApplicationRouter] GET /job/:jobId error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/applications/all - Admin only: all applications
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

      res.json({ success: true, data: applications.map(shape) });
    } catch (error) {
      console.error("[ApplicationRouter] GET /all error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

/**
 * Loads an application and checks that the requester may see it:
 * the candidate who owns it, the recruiter whose company owns the job, or an admin.
 */
async function loadAuthorizedApplication(req: AuthenticatedRequest, id: string) {
  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      candidate: { select: { ...candidateSelect, userId: true } },
      job: { include: { company: { select: { id: true, name: true } } } },
    },
  });
  if (!application) return { error: { status: 404, message: "Application not found" } };

  const user = req.user;
  if (!user) return { error: { status: 401, message: "Authentication required" } };

  if (user.role === "ADMIN") return { application, error: undefined };
  if (user.role === "CANDIDATE") {
    if (application.candidate.userId !== user.id) return { error: { status: 403, message: "Forbidden" } };
    return { application, error: undefined };
  }
  const companyId = await recruiterCompanyId(user.id);
  if (!companyId || companyId !== application.job.companyId) {
    return { error: { status: 403, message: "Forbidden: not your job's application" } };
  }
  return { application, error: undefined };
}

// GET /api/applications/:id - candidate (owner), recruiter (job owner) or admin: one application with profile details
applicationRouter.get(
  "/:id",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const result = await loadAuthorizedApplication(req, req.params.id as string);
      if (result.error) {
        res.status(result.error.status).json({ success: false, message: result.error.message });
        return;
      }
      const { userId: _ignored, ...candidate } = result.application.candidate;
      res.json({ success: true, data: shape({ ...result.application, candidate }) });
    } catch (error) {
      console.error("[ApplicationRouter] GET /:id error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/applications/:id/cv - returns a short-lived-by-design signed link to the CV used for this application
applicationRouter.get(
  "/:id/cv",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const result = await loadAuthorizedApplication(req, req.params.id as string);
      if (result.error) {
        res.status(result.error.status).json({ success: false, message: result.error.message });
        return;
      }
      const { resumePublicId, resumeName } = result.application;
      if (!resumePublicId) {
        res.status(404).json({ success: false, message: "No CV is attached to this application" });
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
        data: { url: signedCvUrl(resumePublicId, requestOrigin), fileName: resumeName ?? "cv" },
      });
    } catch (error) {
      console.error("[ApplicationRouter] GET /:id/cv error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// PATCH /api/applications/:id/status - Recruiter (own company's jobs only) or Admin
applicationRouter.patch(
  "/:id/status",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const { status } = (req.body ?? {}) as { status?: unknown };

      if (!isApplicationStatus(status)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${VALID_APPLICATION_STATUSES.join(", ")}`,
        });
        return;
      }

      const application = await prisma.application.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          job: { select: { title: true, companyId: true, company: { select: { name: true } } } },
          candidate: { select: { name: true, user: { select: { id: true, email: true } } } },
        },
      });

      if (!application) {
        res.status(404).json({ success: false, message: "Application not found" });
        return;
      }

      // Ownership check: a recruiter may only update applications for jobs of their own company.
      if (req.user?.role === "RECRUITER") {
        const companyId = await recruiterCompanyId(req.user.id);
        if (!companyId || companyId !== application.job.companyId) {
          res.status(403).json({ success: false, message: "Forbidden: not your job's application" });
          return;
        }
      }

      if (application.status === status) {
        res.json({ success: true, message: "Status unchanged", data: { id, status } });
        return;
      }

      const updated = await prisma.application.update({ where: { id }, data: { status } });

      const label = STATUS_LABEL[status];
      void notifyUser({
        userId: application.candidate.user.id,
        type: "APPLICATION_STATUS",
        title: `Application update: ${label}`,
        message: `Your application for "${application.job.title}" at ${application.job.company.name} is now "${label}".`,
        link: "candidate-dashboard",
        email: application.candidate.user.email,
      });

      res.json({ success: true, message: `Application marked as ${label}`, data: shape(updated) });
    } catch (error) {
      console.error("[ApplicationRouter] PATCH /:id/status error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

export default applicationRouter;
