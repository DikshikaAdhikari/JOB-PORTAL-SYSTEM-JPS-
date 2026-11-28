import bcrypt from "bcrypt";
import { loginRepository } from "./login.repository.js";
import { signAccessToken, signRefreshToken } from "../../../utils/token.js";

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  user: {
    id: string;
    email: string;
    role: string;
    name: string;
  };
  accessToken: string;
  refreshToken: string;
}

export class LoginService {
  async login(input: LoginInput): Promise<LoginResult> {
    const { email, password } = input;

    if (typeof email !== "string" || !email.includes("@")) {
      throw new Error("INVALID_EMAIL");
    }
    if (typeof password !== "string" || password.trim() === "") {
      throw new Error("INVALID_PASSWORD");
    }

    const user = await loginRepository.findByEmail(email.toLowerCase().trim());

    if (!user) {
      throw new Error("INVALID_CREDENTIALS");
    }

    // Check the password first so that the ban/inactive messages are never shown to someone
    // who does not know the password (avoids revealing which emails are registered or banned).
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error("INVALID_CREDENTIALS");
    }

    if (user.status === "BANNED") {
      throw new Error("ACCOUNT_BANNED");
    }

    if (user.status === "INACTIVE") {
      throw new Error("ACCOUNT_INACTIVE");
    }

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken(tokenPayload);

    // Determine profile name
    let name = user.email;
    if (user.role === "CANDIDATE" && user.candidateProfile) {
      name = user.candidateProfile.name;
    } else if (user.role === "RECRUITER" && user.recruiterProfile) {
      name = user.recruiterProfile.name;
    } else if (user.role === "ADMIN") {
      name = "Admin";
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name,
      },
      accessToken,
      refreshToken,
    };
  }
}

export const loginService = new LoginService();