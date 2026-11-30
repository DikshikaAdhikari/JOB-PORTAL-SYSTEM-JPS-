import { Router } from "express";
import path from "path";
import authRouter from "../modules/auth/auth.route.js";
import candidateRouter from "../modules/candidates/candidate.route.js";
import recruiterRouter from "../modules/recruiters/recruiter.route.js";
import companyRouter from "../modules/companies/company.route.js";
import jobRouter from "../modules/jobs/job.route.js";
import applicationRouter from "../modules/applications/application.route.js";
import adminRouter from "../modules/admin/admin.route.js";
import settingsRouter from "../modules/settings/settings.route.js";
import notificationRouter from "../modules/notifications/notification.route.js";
import { getLocalCvPath } from "../services/cloudinary.service.js";

const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/candidates", candidateRouter);
apiRouter.use("/recruiters", recruiterRouter);
apiRouter.use("/companies", companyRouter);
apiRouter.use("/jobs", jobRouter);
apiRouter.use("/applications", applicationRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/settings", settingsRouter);
apiRouter.use("/notifications", notificationRouter);

// Fallback CV download endpoint for local development
apiRouter.get("/cv/download/:publicId", (req, res) => {
  const publicId = req.params.publicId as string;
  const filePath = getLocalCvPath(publicId);
  if (!filePath) {
    res.status(404).json({ success: false, message: "CV file not found" });
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".doc"
      ? "application/msword"
      : ext === ".docx"
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "application/octet-stream";

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `inline; filename="${path.basename(filePath)}"`);
  res.sendFile(filePath);
});

export default apiRouter;
