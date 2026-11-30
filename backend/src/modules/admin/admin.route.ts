import { Router, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest, UserStatus } from "../../types/index.js";
import { buildPageMeta, parsePagination } from "../../utils/validation.js";

const adminRouter = Router();

const VALID_USER_STATUSES: UserStatus[] = ["ACTIVE", "INACTIVE", "BANNED"];

const isUserStatus = (value: unknown): value is UserStatus =>
  typeof value === "string" && (VALID_USER_STATUSES as string[]).includes(value);

// All routes here require Admin role
adminRouter.use(
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("ADMIN")(req as AuthenticatedRequest, res, next)
);

// GET /api/admin/stats - Admin Dashboard Overview Statistics
adminRouter.get("/stats", async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const [
      totalUsers,
      totalCandidates,
      totalRecruiters,
      totalJobs,
      openJobs,
      pendingJobs,
      suspendedJobs,
      closedJobs,
      draftJobs,
      totalApplications,
      shortlistedApps,
      pendingApps,
      rejectedApps,
      reviewedApps,
      acceptedApps,
      recentUsers,
      recentJobs,
      recentApplications,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.candidateProfile.count(),
      prisma.recruiterProfile.count(),
      prisma.job.count(),
      prisma.job.count({ where: { status: "OPEN" } }),
      prisma.job.count({ where: { status: "PENDING" } }),
      prisma.job.count({ where: { status: "SUSPENDED" } }),
      prisma.job.count({ where: { status: "CLOSED" } }),
      prisma.job.count({ where: { status: "DRAFT" } }),
      prisma.application.count(),
      prisma.application.count({ where: { status: "SHORTLISTED" } }),
      prisma.application.count({ where: { status: "PENDING" } }),
      prisma.application.count({ where: { status: "REJECTED" } }),
      prisma.application.count({ where: { status: "REVIEWED" } }),
      prisma.application.count({ where: { status: "ACCEPTED" } }),
      prisma.user.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          candidateProfile: { select: { name: true } },
          recruiterProfile: { select: { name: true } },
        },
      }),
      prisma.job.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          company: { select: { id: true, name: true, location: true } },
          _count: { select: { applications: true } },
        },
      }),
      prisma.application.findMany({
        take: 6,
        orderBy: { appliedAt: "desc" },
        include: {
          candidate: { select: { id: true, name: true, phone: true } },
          job: { select: { id: true, title: true, company: { select: { name: true } } } },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        counts: {
          totalUsers,
          totalCandidates,
          totalRecruiters,
          totalJobs,
          openJobs,
          pendingJobs,
          suspendedJobs,
          closedJobs,
          draftJobs,
          totalApplications,
          shortlistedApps,
          pendingApps,
          rejectedApps,
          reviewedApps,
          acceptedApps,
        },
        recentActivity: {
          users: recentUsers,
          jobs: recentJobs,
          applications: recentApplications,
        },
      },
    });
  } catch (error) {
    console.error("[AdminRouter] GET /stats error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// GET /api/admin/companies - Admin: all companies with their recruiter and job/application counts
adminRouter.get("/companies", async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        recruiter: { select: { id: true, name: true, user: { select: { id: true, email: true, status: true } } } },
        _count: { select: { jobs: true } },
        jobs: { select: { status: true, _count: { select: { applications: true } } } },
      },
    });

    const data = companies.map(({ jobs, ...company }) => ({
      ...company,
      openJobs: jobs.filter((job) => job.status === "OPEN").length,
      totalApplications: jobs.reduce((sum, job) => sum + job._count.applications, 0),
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.error("[AdminRouter] GET /companies error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// GET /api/admin/users - Admin: list system users
// Optional query: page, limit (default 50, max 100)
adminRouter.get("/users", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const pagination = parsePagination(req.query);

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        skip: pagination.skip,
        take: pagination.limit,
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          candidateProfile: { select: { id: true, name: true, phone: true } },
          recruiterProfile: { select: { id: true, name: true, position: true, company: { select: { id: true, name: true } } } },
        },
      }),
      prisma.user.count(),
    ]);

    res.json({ success: true, data: users, meta: buildPageMeta(total, pagination) });
  } catch (error) {
    console.error("[AdminRouter] GET /users error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// PATCH /api/admin/users/:id/status - Admin: update user status (ACTIVE, INACTIVE, BANNED)
// Admins cannot change their own status, and administrator accounts can never be banned or deactivated.
adminRouter.patch("/users/:id/status", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { status } = (req.body ?? {}) as { status?: unknown };

    if (!isUserStatus(status)) {
      res.status(400).json({ success: false, message: "Invalid user status" });
      return;
    }

    if (req.user?.id === id) {
      res.status(400).json({ success: false, message: "You cannot change your own account status" });
      return;
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!target) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    if (target.role === "ADMIN") {
      res.status(403).json({
        success: false,
        message: "Administrator accounts cannot be banned or deactivated",
      });
      return;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { status },
      select: { id: true, email: true, role: true, status: true },
    });

    res.json({ success: true, message: `User status changed to ${status}`, data: updated });
  } catch (error) {
    console.error("[AdminRouter] PATCH /users/:id/status error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

export default adminRouter;