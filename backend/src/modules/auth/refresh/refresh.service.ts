import { refreshRepository } from "./refresh.repository.js";
import { signAccessToken, verifyRefreshToken } from "../../../utils/token.js";

export interface RefreshResult {
  user: {
    id: string;
    email: string;
    role: string;
    name: string;
  };
  accessToken: string;
}

export class RefreshService {
  async refresh(refreshToken: unknown): Promise<RefreshResult> {
    if (typeof refreshToken !== "string" || refreshToken.trim() === "") {
      throw new Error("REFRESH_TOKEN_REQUIRED");
    }

    const verified = verifyRefreshToken(refreshToken.trim());
    if (!verified.ok) {
      throw new Error(verified.reason === "expired" ? "REFRESH_TOKEN_EXPIRED" : "INVALID_REFRESH_TOKEN");
    }

    // Always re-check the account: a banned, inactive or deleted user must not get a new access token.
    const account = await refreshRepository.findAccountById(verified.payload.id);
    if (!account) {
      throw new Error("INVALID_REFRESH_TOKEN");
    }
    if (account.status === "BANNED") {
      throw new Error("ACCOUNT_BANNED");
    }
    if (account.status === "INACTIVE") {
      throw new Error("ACCOUNT_INACTIVE");
    }

    let name = account.email;
    if (account.role === "CANDIDATE" && account.candidateProfile) {
      name = account.candidateProfile.name;
    } else if (account.role === "RECRUITER" && account.recruiterProfile) {
      name = account.recruiterProfile.name;
    } else if (account.role === "ADMIN") {
      name = "Admin";
    }

    // The role is read from the database, not from the old token, so role changes apply immediately.
    const accessToken = signAccessToken({ id: account.id, email: account.email, role: account.role });

    return {
      user: { id: account.id, email: account.email, role: account.role, name },
      accessToken,
    };
  }
}

export const refreshService = new RefreshService();