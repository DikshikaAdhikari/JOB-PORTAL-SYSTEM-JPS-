import { Router } from "express";
import { registerController } from "./register.controller.js";

const registerRouter = Router();

// POST /api/auth/register
registerRouter.post("/", (req, res) => registerController.register(req, res));

export default registerRouter;
