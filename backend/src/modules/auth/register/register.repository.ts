import { prisma } from "../../../config/db.js";
import bcrypt from "bcrypt";

export interface RegisterInput {
  email: string;
  password: string;
  role: "CANDIDATE" | "RECRUITER";
  name: string;
  // Candidate-specific
  phone?: string;
  bio?: string;
  skills?: string;
  // Recruiter-specific
  position?: string;
  companyName?: string;
}

export class RegisterRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  async createCandidate(input: RegisterInput) {
    const hashedPassword = await bcrypt.hash(input.password, 12);
    return prisma.user.create({
      data: {
        email: input.email.toLowerCase().trim(),
        password: hashedPassword,
        role: "CANDIDATE",
        candidateProfile: {
          create: {
            name: input.name.trim(),
            phone: input.phone,
            bio: input.bio,
            skills: input.skills,
          },
        },
      },
      include: {
        candidateProfile: true,
      },
    });
  }

  async createRecruiter(input: RegisterInput) {
    const hashedPassword = await bcrypt.hash(input.password, 12);
    return prisma.user.create({
      data: {
        email: input.email.toLowerCase().trim(),
        password: hashedPassword,
        role: "RECRUITER",
        recruiterProfile: {
          create: {
            name: input.name.trim(),
            phone: input.phone,
            position: input.position,
            ...(input.companyName
              ? {
                  company: {
                    create: {
                      name: input.companyName.trim(),
                    },
                  },
                }
              : {}),
          },
        },
      },
      include: {
        recruiterProfile: {
          include: { company: true },
        },
      },
    });
  }
}

export const registerRepository = new RegisterRepository();
