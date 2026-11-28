import { Request, Response } from "express";
import { loginService } from "./login.service.js";

export class LoginController {
  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
      return;
    }

    try {
      const result = await loginService.login({ email, password });

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (error: unknown) {
      const errMessage = error instanceof Error ? error.message : "LOGIN_ERROR";

      if (errMessage === "INVALID_CREDENTIALS") {
        res.status(401).json({ success: false, message: "Invalid email or password" });
      } else if (errMessage === "ACCOUNT_BANNED") {
        res.status(403).json({ success: false, message: "Your account has been banned" });
      } else if (errMessage === "ACCOUNT_INACTIVE") {
        res.status(403).json({ success: false, message: "Your account is inactive" });
      } else if (errMessage === "INVALID_EMAIL") {
        res.status(400).json({ success: false, message: "Invalid email format" });
      } else if (errMessage === "INVALID_PASSWORD") {
        res.status(400).json({ success: false, message: "Password is required" });
      } else {
        console.error("[LoginController] Unexpected error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
      }
    }
  }
}

export const loginController = new LoginController();
