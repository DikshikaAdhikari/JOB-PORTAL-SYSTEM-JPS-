import { Router } from "express";
import authRouter from "../modules/auth/auth.route.js";
import candidateRouter from "../modules/candidates/candidate.route.js";
import recruiterRouter from "../modules/recruiters/recruiter.route.js";
import companyRouter from "../modules/companies/company.route.js";
import jobRouter from "../modules/jobs/job.route.js";
import applicationRouter from "../modules/applications/application.route.js";
import adminRouter from "../modules/admin/admin.route.js";
import settingsRouter from "../modules/settings/settings.route.js";

const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/candidates", candidateRouter);
apiRouter.use("/recruiters", recruiterRouter);
apiRouter.use("/companies", companyRouter);
apiRouter.use("/jobs", jobRouter);
apiRouter.use("/applications", applicationRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/settings", settingsRouter);

export default apiRouter;
