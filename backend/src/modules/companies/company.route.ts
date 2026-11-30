import { Router, Request, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest } from "../../types/index.js";

const companyRouter = Router();

// GET /api/companies - Public: list all companies
companyRouter.get("/", async (_req: Request, res: Response): Promise<void> => {
  try {
    const companies = await prisma.company.findMany({
      include: { recruiter: { select: { name: true } }, jobs: { where: { status: "OPEN" } } },
    });
    res.json({ success: true, data: companies });
  } catch (error) {
    console.error("[CompanyRouter] GET / error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// GET /api/companies/:id - Public: get company by id
companyRouter.get("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const company = await prisma.company.findUnique({
      where: { id },
      include: { recruiter: { select: { name: true } }, jobs: { where: { status: "OPEN" } } },
    });

    if (!company) {
      res.status(404).json({ success: false, message: "Company not found" });
      return;
    }

    res.json({ success: true, data: company });
  } catch (error) {
    console.error("[CompanyRouter] GET /:id error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// PATCH /api/companies/:id - Recruiter: update own company
companyRouter.patch(
  "/:id",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("RECRUITER", "ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const body = (req.body ?? {}) as Record<string, unknown>;
      const data: { name?: string; description?: string | null; location?: string | null; website?: string | null } = {};

      if (body.name !== undefined) {
        if (typeof body.name !== "string" || body.name.trim() === "" || body.name.trim().length > 150) {
          res.status(400).json({ success: false, message: "Company name is required (150 characters maximum)" });
          return;
        }
        data.name = body.name.trim();
      }
      if (body.description !== undefined) {
        if (typeof body.description !== "string" || body.description.length > 3000) {
          res.status(400).json({ success: false, message: "Description must be 3000 characters or fewer" });
          return;
        }
        data.description = body.description.trim() === "" ? null : body.description;
      }
      if (body.location !== undefined) {
        if (typeof body.location !== "string" || body.location.length > 200) {
          res.status(400).json({ success: false, message: "Location must be 200 characters or fewer" });
          return;
        }
        data.location = body.location.trim() === "" ? null : body.location.trim();
      }
      if (body.website !== undefined) {
        if (typeof body.website !== "string" || body.website.length > 300) {
          res.status(400).json({ success: false, message: "Website must be 300 characters or fewer" });
          return;
        }
        const site = body.website.trim();
        if (site !== "" && !/^https?:\/\//i.test(site)) {
          res.status(400).json({ success: false, message: "Website must start with http:// or https://" });
          return;
        }
        data.website = site === "" ? null : site;
      }

      // Ensure recruiter owns the company (unless admin)
      if (req.user?.role === "RECRUITER") {
        const profile = await prisma.recruiterProfile.findUnique({ where: { userId: req.user.id } });
        const company = await prisma.company.findUnique({ where: { id } });
        if (!company || company.recruiterId !== profile?.id) {
          res.status(403).json({ success: false, message: "Forbidden: not your company" });
          return;
        }
      }

      const updated = await prisma.company.update({
        where: { id },
        data,
      });

      res.json({ success: true, data: updated });
    } catch (error) {
      console.error("[CompanyRouter] PATCH /:id error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

export default companyRouter;