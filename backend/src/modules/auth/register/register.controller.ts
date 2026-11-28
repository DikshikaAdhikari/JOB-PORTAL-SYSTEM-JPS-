import { Request, Response } from "express";
import { registerService } from "./register.service.js";

export class RegisterController {
  async register(req: Request, res: Response): Promise<void> {
    const { email, password, role, name, phone, bio, skills, position, companyName } = req.body;

    if (!email || !password || !role || !name) {
      res.status(400).json({
        success: false,
        message: "email, password, role, and name are required",
      });
      return;
    }

    try {
      const user = await registerService.register({
        email,
        password,
        role,
        name,
        phone,
        bio,
        skills,
        position,
        companyName,
      });

      res.status(201).json({
        success: true,
        message: "Registration successful. Please log in.",
        data: { user },
      });
    } catch (error: unknown) {
      const errMessage = error instanceof Error ? error.message : "REGISTER_ERROR";

      if (errMessage === "EMAIL_TAKEN") {
        res.status(409).json({ success: false, message: "An account with this email already exists" });
      } else if (errMessage === "INVALID_EMAIL") {
        res.status(400).json({ success: false, message: "Invalid email address" });
      } else if (errMessage === "WEAK_PASSWORD") {
        res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
      } else if (errMessage === "NAME_REQUIRED") {
        res.status(400).json({ success: false, message: "Full name is required" });
      } else if (errMessage === "INVALID_ROLE") {
        res.status(400).json({ success: false, message: "Role must be CANDIDATE or RECRUITER" });
      } else if (errMessage === "COMPANY_REQUIRED") {
        res.status(400).json({ success: false, message: "Company name is required for Recruiter registration" });
      } else {
        console.error("[RegisterController] Unexpected error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
      }
    }
  }
}

export const registerController = new RegisterController();
