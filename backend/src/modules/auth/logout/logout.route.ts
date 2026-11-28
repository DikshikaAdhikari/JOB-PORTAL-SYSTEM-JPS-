import { Router } from "express";
import { logoutController } from "./logout.controller.js";
import { AuthenticatedRequest } from "../../../types/index.js";

const logoutRouter = Router();

// POST /api/auth/logout
// Deliberately does NOT require a valid access token: a user whose access token has already
// expired (or whose account was banned) must still be able to end their session cleanly.
// Logout is stateless - the client discards its tokens.
logoutRouter.post("/", (req, res) => logoutController.logout(req as AuthenticatedRequest, res));

export default logoutRouter;
