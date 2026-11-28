import { Response } from "express";
import { logoutService } from "./logout.service.js";
import { AuthenticatedRequest } from "../../../types/index.js";

export class LogoutController {
  async logout(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (userId) {
        await logoutService.logout(userId);
      }

      res.status(200).json({
        success: true,
        message: "Logged out successfully. Please clear your tokens on the client.",
      });
    } catch (error) {
      console.error("[LogoutController] Error:", error);
      res.status(500).json({
        success: false,
        message: "Internal server error during logout",
      });
    }
  }
}

export const logoutController = new LogoutController();
