import { prisma } from "../../../config/db.js";

export class LoginRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: {
        candidateProfile: true,
        recruiterProfile: {
          include: {
            company: true,
          },
        },
      },
    });
  }
}

export const loginRepository = new LoginRepository();
