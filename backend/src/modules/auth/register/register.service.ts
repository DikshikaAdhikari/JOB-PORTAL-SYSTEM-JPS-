import { registerRepository, RegisterInput } from "./register.repository.js";

export class RegisterService {
  async register(input: RegisterInput) {
    const { email, password, role, name } = input;

    if (!email || !email.includes("@")) {
      throw new Error("INVALID_EMAIL");
    }
    if (!password || password.length < 6) {
      throw new Error("WEAK_PASSWORD");
    }
    if (!name || !name.trim()) {
      throw new Error("NAME_REQUIRED");
    }
    if (!["CANDIDATE", "RECRUITER"].includes(role)) {
      throw new Error("INVALID_ROLE");
    }
    if (role === "RECRUITER" && !input.companyName?.trim()) {
      throw new Error("COMPANY_REQUIRED");
    }

    const existing = await registerRepository.findByEmail(email.toLowerCase().trim());
    if (existing) {
      throw new Error("EMAIL_TAKEN");
    }

    if (role === "CANDIDATE") {
      const user = await registerRepository.createCandidate(input);
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.candidateProfile?.name ?? name,
      };
    } else {
      const user = await registerRepository.createRecruiter(input);
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.recruiterProfile?.name ?? name,
      };
    }
  }
}

export const registerService = new RegisterService();
