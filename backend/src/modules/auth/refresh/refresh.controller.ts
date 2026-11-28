import { Request, Response } from "express";
import { refreshService } from "./refresh.service.js";

const ERROR_RESPONSES: Record<string, { status: number; message: string }> = {
  REFRESH_TOKEN_REQUIRED: { status: 400, message: "Refresh token is required" },
  REFRESH_TOKEN_EXPIRED: { status: 401, message: "Session expired. Please log in again." },
  INVALID_REFRESH_TOKEN: { status: 401, message: "Invalid session. Please log in again." },
  ACCOUNT_BANNED: { status: 403, message: "Your account has been banned" },
  ACCOUNT_INACTIVE: { status: 403, message: "Your account is inactive" },
};

export class RefreshController {
  async refresh(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = (req.body ?? {}) as { refreshToken?: unknown };
      const result = await refreshService.refresh(refreshToken);

      res.status(200).json({
        success: true,
        message: "Token refreshed",
        data: result,
      });
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      const mapped = ERROR_RESPONSES[code];

      if (mapped) {
        res.status(mapped.status).json({ success: false, code, message: mapped.message });
        return;
      }

      console.error("[RefreshController] Error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
}

export const refreshController = new RefreshController();