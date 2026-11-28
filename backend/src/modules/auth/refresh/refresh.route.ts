import { Router } from "express";
import { refreshController } from "./refresh.controller.js";

const refreshRouter = Router();

// POST /api/auth/refresh  (body: { refreshToken })
refreshRouter.post("/", (req, res) => refreshController.refresh(req, res));

export default refreshRouter;