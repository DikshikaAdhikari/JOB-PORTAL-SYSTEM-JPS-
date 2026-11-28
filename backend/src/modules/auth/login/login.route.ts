import { Router } from "express";
import { loginController } from "./logincontroller.js";

const loginRouter = Router();

// POST /api/auth/login
loginRouter.post("/", (req, res) => loginController.login(req, res));

export default loginRouter;
