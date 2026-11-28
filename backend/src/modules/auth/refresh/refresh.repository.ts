import { prisma } from "../../../config/db.js";

export class RefreshRepository {
  async findAccountById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        candidateProfile: { select: { name: true } },
        recruiterProfile: { select: { name: true } },
      },
    });
  }
}

export const refreshRepository = new RefreshRepository();