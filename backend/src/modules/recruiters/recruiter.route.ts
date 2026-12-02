import { Router, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest } from "../../types/index.js";

const recruiterRouter = Router();

// GET /api/recruiters/me - Get own recruiter profile
recruiterRouter.get(
  "/me",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const profile = await prisma.recruiterProfile.findUnique({
        where: { userId },
        include: { company: { include: { jobs: { orderBy: { createdAt: "desc" } } } } },
      });

      if (!profile) {
        res.status(404).json({ success: false, message: "Recruiter profile not found" });
        return;
      }

      res.json({ success: true, data: profile });
    } catch (error) {
      console.error("[RecruiterRouter] GET /me error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// PATCH /api/recruiters/me - Update own profile
recruiterRouter.patch(
  "/me",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.id as string;
      const { name, phone, position } = (req.body ?? {}) as Record<string, unknown>;
      const data: { name?: string; phone?: string | null; position?: string | null } = {};

      if (name !== undefined) {
        if (typeof name !== "string" || name.trim() === "" || name.trim().length > 100) {
          res.status(400).json({ success: false, message: "Name is required and must be 100 characters or fewer" });
          return;
        }
        data.name = name.trim();
      }
      if (phone !== undefined) {
        if (typeof phone !== "string" || phone.length > 30) {
          res.status(400).json({ success: false, message: "Phone must be 30 characters or fewer" });
          return;
        }
        data.phone = phone.trim() === "" ? null : phone.trim();
      }
      if (position !== undefined) {
        if (typeof position !== "string" || position.length > 100) {
          res.status(400).json({ success: false, message: "Position must be 100 characters or fewer" });
          return;
        }
        data.position = position.trim() === "" ? null : position.trim();
      }

      const updated = await prisma.recruiterProfile.update({ where: { userId }, data });

      res.json({ success: true, data: updated });
    } catch (error) {
      console.error("[RecruiterRouter] PATCH /me error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

// GET /api/recruiters - Admin only: list all recruiters
recruiterRouter.get(
  "/",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("ADMIN")(req as AuthenticatedRequest, res, next),
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const recruiters = await prisma.recruiterProfile.findMany({
        include: {
          user: { select: { id: true, email: true, role: true, status: true, createdAt: true } },
          company: true,
        },
      });
      res.json({ success: true, data: recruiters });
    } catch (error) {
      console.error("[RecruiterRouter] GET / error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

export default recruiterRouter;