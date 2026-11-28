import { Router, Request, Response } from "express";
import { prisma } from "../../config/db.js";
import { Prisma } from "../../generated/prisma/client.js";
import { authenticateToken, authorizeRoles, optionalAuthenticate } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest, JobStatus } from "../../types/index.js";
import { buildPageMeta, cleanString, optionalText, parsePagination, queryString } from "../../utils/validation.js";

const jobRouter = Router();

const ALL_JOB_STATUSES: JobStatus[] = ["OPEN", "CLOSED", "DRAFT", "PENDING", "SUSPENDED"];
// Statuses that anonymous visitors and candidates may see. DRAFT, PENDING and SUSPENDED stay private.
const PUBLICLY_VIEWABLE_STATUSES: JobStatus[] = ["OPEN", "CLOSED"];

const MAX_TITLE = 200;
const MAX_DESCRIPTION = 10000;
const MAX_LOCATION = 200;
const MAX_SALARY = 100;

const isJobStatus = (value: unknown): value is JobStatus =>
  typeof value === "string" && (ALL_JOB_STATUSES as string[]).includes(value);

async function getRecruiterCompanyId(userId: string): Promise<string | null> {
  const profile = await prisma.recruiterProfile.findUnique({
    where: { userId },
    select: { company: { select: { id: true } } },
  });
  return profile?.company?.id ?? null;
}

// Recruiters may not lift an admin suspension, and may not suspend jobs themselves.
function recruiterStatusError(current: JobStatus, next: JobStatus): string | null {
  if (current === "SUSPENDED") {
    return "This job was suspended by an administrator and can only be changed by an admin";
  }
  if (next === "SUSPENDED") {
    return "Only administrators can suspend a job";
  }
  return null;
}

const publicCompanySelect = {
  id: true,
  name: true,
  location: true,
  website: true,
  description: true,
} as const;

// ==========================================
// 1. CANDIDATE / PUBLIC ENDPOINTS
// ==========================================

// GET /api/jobs/saved/my - Candidate: get all saved jobs
jobRouter.get(
  "/saved/my",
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
              _count: { select: { applications: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      res.json({ success: true, data: saved });
    } catch (error) {
      console.error("[JobRouter] GET /saved/my error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// POST /api/jobs/:id/save - Candidate: toggle save/bookmark a job
jobRouter.post(
  "/:id/save",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("CANDIDATE")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const jobId = req.params.id as string;
      const userId = req.user?.id as string;

      const candidate = await prisma.candidateProfile.findUnique({
        where: { userId },
      });

      if (!candidate) {
        res.status(404).json({ success: false, message: "Candidate profile not found" });
        return;
      }

      const job = await prisma.job.findUnique({ where: { id: jobId } });
      if (!job || !PUBLICLY_VIEWABLE_STATUSES.includes(job.status)) {
        res.status(404).json({ success: false, message: "Job not found" });
        return;
      }

      const existing = await prisma.savedJob.findUnique({
        where: {
          candidateId_jobId: {
            candidateId: candidate.id,
            jobId,
          },
        },
      });

      if (existing) {
        await prisma.savedJob.delete({
          where: { id: existing.id },
        });
        res.json({ success: true, isSaved: false, message: "Job removed from saved list" });
      } else {
        const saved = await prisma.savedJob.create({
          data: {
            candidateId: candidate.id,
            jobId,
          },
        });
        res.json({ success: true, isSaved: true, message: "Job saved successfully", data: saved });
      }
    } catch (error) {
      console.error("[JobRouter] POST /:id/save error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/jobs/recruiter/my - Recruiter: get all jobs posted by the recruiter's company
jobRouter.get(
  "/recruiter/my",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const recruiterProfile = await prisma.recruiterProfile.findUnique({
        where: { userId },
        include: { company: true },
      });

      if (!recruiterProfile?.company) {
        res.status(404).json({ success: false, message: "Company profile not found for recruiter" });
        return;
      }

      const jobs = await prisma.job.findMany({
        where: { companyId: recruiterProfile.company.id },
        include: {
          company: true,
          _count: { select: { applications: true } },
          applications: {
            take: 5,
            orderBy: { appliedAt: "desc" },
            include: {
              candidate: {
                select: { id: true, name: true, phone: true, skills: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      res.json({ success: true, data: jobs });
    } catch (error) {
      console.error("[JobRouter] GET /recruiter/my error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/jobs/admin/all - Admin: view all jobs (including PENDING, SUSPENDED, OPEN, CLOSED, DRAFT)
// Optional query: status, keyword, page, limit (default 100, max 200)
jobRouter.get(
  "/admin/all",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const status = queryString(req.query.status, 20);
      const keyword = queryString(req.query.keyword);

      if (status && status !== "ALL" && !isJobStatus(status)) {
        res.status(400).json({
          success: false,
          message: `status must be ALL or one of: ${ALL_JOB_STATUSES.join(", ")}`,
        });
        return;
      }

      const where: Prisma.JobWhereInput = {
        ...(status && status !== "ALL" && isJobStatus(status) ? { status } : {}),
        ...(keyword
          ? {
              OR: [
                { title: { contains: keyword, mode: "insensitive" } },
                { location: { contains: keyword, mode: "insensitive" } },
                { company: { name: { contains: keyword, mode: "insensitive" } } },
              ],
            }
          : {}),
      };

      const pagination = parsePagination(req.query, { defaultLimit: 100, maxLimit: 200 });

      const [jobs, total] = await Promise.all([
        prisma.job.findMany({
          where,
          include: {
            company: {
              include: {
                recruiter: {
                  include: {
                    user: { select: { id: true, email: true, status: true } },
                  },
                },
              },
            },
            _count: { select: { applications: true, savedJobs: true } },
          },
          orderBy: { createdAt: "desc" },
          skip: pagination.skip,
          take: pagination.limit,
        }),
        prisma.job.count({ where }),
      ]);

      res.json({ success: true, data: jobs, meta: buildPageMeta(total, pagination) });
    } catch (error) {
      console.error("[JobRouter] GET /admin/all error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/jobs - Public/Candidate: browse jobs. Public visitors ONLY ever see OPEN jobs.
// Optional query: keyword, location, companyId, page, limit (default 50, max 100)
jobRouter.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const keyword = queryString(req.query.keyword);
    const location = queryString(req.query.location);
    const companyId = queryString(req.query.companyId, 64);

    const where: Prisma.JobWhereInput = {
      status: "OPEN",
      ...(companyId ? { companyId } : {}),
      ...(keyword
        ? {
            OR: [
              { title: { contains: keyword, mode: "insensitive" } },
              { description: { contains: keyword, mode: "insensitive" } },
              { company: { name: { contains: keyword, mode: "insensitive" } } },
            ],
          }
        : {}),
      ...(location ? { location: { contains: location, mode: "insensitive" } } : {}),
    };

    const pagination = parsePagination(req.query);

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        include: {
          company: { select: publicCompanySelect },
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      prisma.job.count({ where }),
    ]);

    res.json({ success: true, data: jobs, meta: buildPageMeta(total, pagination) });
  } catch (error) {
    console.error("[JobRouter] GET / error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// GET /api/jobs/:id - Public: get job by id.
// DRAFT / PENDING / SUSPENDED jobs are only visible to admins and to the recruiter who owns the job.
jobRouter.get(
  "/:id",
  (req, res, next) => optionalAuthenticate(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const job = await prisma.job.findUnique({
        where: { id },
        include: {
          company: { select: publicCompanySelect },
          _count: { select: { applications: true } },
        },
      });

      if (!job) {
        res.status(404).json({ success: false, message: "Job not found" });
        return;
      }

      if (!PUBLICLY_VIEWABLE_STATUSES.includes(job.status)) {
        let allowed = false;
        if (req.user?.role === "ADMIN") {
          allowed = true;
        } else if (req.user?.role === "RECRUITER") {
          const companyId = await getRecruiterCompanyId(req.user.id);
          allowed = companyId !== null && companyId === job.companyId;
        }

        if (!allowed) {
          // 404 (not 403) so that private jobs cannot be discovered by probing ids.
          res.status(404).json({ success: false, message: "Job not found" });
          return;
        }
      }

      res.json({ success: true, data: job });
    } catch (error) {
      console.error("[JobRouter] GET /:id error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// ==========================================
// 2. RECRUITER & ADMIN MANAGEMENT ENDPOINTS
// ==========================================

// POST /api/jobs - Recruiter: create a new job
jobRouter.post(
  "/",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const body = (req.body ?? {}) as Record<string, unknown>;

      const title = cleanString(body.title, MAX_TITLE);
      if (!title) {
        res.status(400).json({ success: false, message: `Valid job title is required (max ${MAX_TITLE} characters)` });
        return;
      }
      const description = cleanString(body.description, MAX_DESCRIPTION);
      if (!description) {
        res.status(400).json({
          success: false,
          message: `Valid job description is required (max ${MAX_DESCRIPTION} characters)`,
        });
        return;
      }
      const location = optionalText(body.location, MAX_LOCATION);
      if (!location.ok) {
        res.status(400).json({ success: false, message: `location must be text up to ${MAX_LOCATION} characters` });
        return;
      }
      const salary = optionalText(body.salary, MAX_SALARY);
      if (!salary.ok) {
        res.status(400).json({ success: false, message: `salary must be text up to ${MAX_SALARY} characters` });
        return;
      }
      if (body.status !== undefined && !isJobStatus(body.status)) {
        res.status(400).json({ success: false, message: `status must be one of: ${ALL_JOB_STATUSES.join(", ")}` });
        return;
      }
      const jobStatus: JobStatus = isJobStatus(body.status) ? body.status : "OPEN";

      let companyId: string | null = null;

      if (req.user?.role === "RECRUITER") {
        companyId = await getRecruiterCompanyId(userId);

        if (!companyId) {
          res.status(400).json({
            success: false,
            message: "You must establish a company profile before posting jobs",
          });
          return;
        }

        if (jobStatus === "SUSPENDED") {
          res.status(403).json({ success: false, message: "Only administrators can suspend a job" });
          return;
        }
      } else if (req.user?.role === "ADMIN") {
        if (typeof body.companyId === "string" && body.companyId.trim()) {
          const company = await prisma.company.findUnique({ where: { id: body.companyId.trim() } });
          if (!company) {
            res.status(404).json({ success: false, message: "Company not found" });
            return;
          }
          companyId = company.id;
        } else {
          // If admin posts without specifying company, pick first available company
          const firstComp = await prisma.company.findFirst();
          if (!firstComp) {
            res.status(400).json({ success: false, message: "No company available to associate job with" });
            return;
          }
          companyId = firstComp.id;
        }
      }

      if (!companyId) {
        res.status(400).json({ success: false, message: "Company ID is missing" });
        return;
      }

      const job = await prisma.job.create({
        data: {
          companyId,
          title,
          description,
          location: location.value,
          salary: salary.value,
          status: jobStatus,
        },
        include: { company: true },
      });

      res.status(201).json({ success: true, message: "Job listing created successfully", data: job });
    } catch (error) {
      console.error("[JobRouter] POST / error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

interface JobUpdateData {
  title?: string;
  description?: string;
  location?: string | null;
  salary?: string | null;
  status?: JobStatus;
}

// PATCH /api/jobs/:id - Recruiter (own) or Admin (any)
jobRouter.patch(
  "/:id",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const body = (req.body ?? {}) as Record<string, unknown>;

      const existingJob = await prisma.job.findUnique({ where: { id } });

      if (!existingJob) {
        res.status(404).json({ success: false, message: "Job not found" });
        return;
      }

      if (req.user?.role === "RECRUITER") {
        const companyId = await getRecruiterCompanyId(req.user.id);

        if (!companyId || existingJob.companyId !== companyId) {
          res.status(403).json({ success: false, message: "Forbidden: You can only edit your own company's jobs" });
          return;
        }
      }

      const dataToUpdate: JobUpdateData = {};

      if (body.title !== undefined) {
        const title = cleanString(body.title, MAX_TITLE);
        if (!title) {
          res.status(400).json({ success: false, message: `title must be non-empty text up to ${MAX_TITLE} characters` });
          return;
        }
        dataToUpdate.title = title;
      }
      if (body.description !== undefined) {
        const description = cleanString(body.description, MAX_DESCRIPTION);
        if (!description) {
          res.status(400).json({
            success: false,
            message: `description must be non-empty text up to ${MAX_DESCRIPTION} characters`,
          });
          return;
        }
        dataToUpdate.description = description;
      }
      if (body.location !== undefined) {
        const location = optionalText(body.location, MAX_LOCATION);
        if (!location.ok) {
          res.status(400).json({ success: false, message: `location must be text up to ${MAX_LOCATION} characters` });
          return;
        }
        dataToUpdate.location = location.value;
      }
      if (body.salary !== undefined) {
        const salary = optionalText(body.salary, MAX_SALARY);
        if (!salary.ok) {
          res.status(400).json({ success: false, message: `salary must be text up to ${MAX_SALARY} characters` });
          return;
        }
        dataToUpdate.salary = salary.value;
      }
      if (body.status !== undefined) {
        if (!isJobStatus(body.status)) {
          res.status(400).json({ success: false, message: `status must be one of: ${ALL_JOB_STATUSES.join(", ")}` });
          return;
        }
        if (req.user?.role === "RECRUITER") {
          const statusError = recruiterStatusError(existingJob.status, body.status);
          if (statusError) {
            res.status(403).json({ success: false, message: statusError });
            return;
          }
        }
        dataToUpdate.status = body.status;
      } else if (req.user?.role === "RECRUITER" && existingJob.status === "SUSPENDED") {
        res.status(403).json({
          success: false,
          message: "This job was suspended by an administrator and can only be changed by an admin",
        });
        return;
      }

      const updated = await prisma.job.update({
        where: { id },
        data: dataToUpdate,
        include: { company: true },
      });

      res.json({ success: true, message: "Job updated successfully", data: updated });
    } catch (error) {
      console.error("[JobRouter] PATCH /:id error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// PATCH /api/jobs/:id/status - Update status directly (Admin or Recruiter own)
jobRouter.patch(
  "/:id/status",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const { status } = (req.body ?? {}) as { status?: unknown };

      if (!isJobStatus(status)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${ALL_JOB_STATUSES.join(", ")}`,
        });
        return;
      }

      const existingJob = await prisma.job.findUnique({ where: { id } });
      if (!existingJob) {
        res.status(404).json({ success: false, message: "Job not found" });
        return;
      }

      if (req.user?.role === "RECRUITER") {
        const companyId = await getRecruiterCompanyId(req.user.id);

        if (!companyId || existingJob.companyId !== companyId) {
          res.status(403).json({ success: false, message: "Forbidden: Not your job" });
          return;
        }

        const statusError = recruiterStatusError(existingJob.status, status);
        if (statusError) {
          res.status(403).json({ success: false, message: statusError });
          return;
        }
      }

      const updated = await prisma.job.update({
        where: { id },
        data: { status },
      });

      res.json({ success: true, message: `Job status updated to ${status}`, data: updated });
    } catch (error) {
      console.error("[JobRouter] PATCH /:id/status error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// DELETE /api/jobs/:id - Recruiter (own) or Admin (any)
jobRouter.delete(
  "/:id",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;

      const existingJob = await prisma.job.findUnique({ where: { id } });
      if (!existingJob) {
        res.status(404).json({ success: false, message: "Job not found" });
        return;
      }

      if (req.user?.role === "RECRUITER") {
        const companyId = await getRecruiterCompanyId(req.user.id);

        if (!companyId || existingJob.companyId !== companyId) {
          res.status(403).json({ success: false, message: "Forbidden: You can only delete your own company's jobs" });
          return;
        }
      }

      await prisma.job.delete({ where: { id } });
      res.json({ success: true, message: "Job listing permanently deleted" });
    } catch (error) {
      console.error("[JobRouter] DELETE /:id error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

export default jobRouter;