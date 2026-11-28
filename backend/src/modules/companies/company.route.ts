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
      const { name, description, location, website } = req.body;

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
        data: { name, description, location, website },
      });

      res.json({ success: true, data: updated });
    } catch (error) {
      console.error("[CompanyRouter] PATCH /:id error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
);

export default companyRouter;
