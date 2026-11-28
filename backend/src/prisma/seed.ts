import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

// The admin account is configured ONLY through environment variables (backend/.env).
// Never hard-code credentials in this file.
const databaseUrl = process.env.DATABASE_URL;
const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
const adminPassword = process.env.ADMIN_PASSWORD;
const rotatePassword = process.env.ADMIN_ROTATE_PASSWORD === "true";

const MIN_PASSWORD_LENGTH = 12;

function fail(message: string): never {
  console.error(`❌ ${message}`);
  process.exit(1);
}

if (!databaseUrl) fail("DATABASE_URL is not set in backend/.env");
if (!adminEmail || !adminEmail.includes("@")) fail("ADMIN_EMAIL is missing or invalid in backend/.env");
if (!adminPassword || adminPassword.length < MIN_PASSWORD_LENGTH) {
  fail(`ADMIN_PASSWORD is missing or shorter than ${MIN_PASSWORD_LENGTH} characters in backend/.env`);
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (existingAdmin && !rotatePassword) {
    console.log(`ℹ️  Admin user already exists (${adminEmail}). Skipping.`);
    console.log("   To change its password, set ADMIN_ROTATE_PASSWORD=true and run the seed once.");
  } else if (existingAdmin) {
    if (existingAdmin.role !== "ADMIN") {
      fail(`${adminEmail} exists but is not an ADMIN account. Refusing to change its password.`);
    }
    const hashedPassword = await bcrypt.hash(adminPassword as string, 12);
    await prisma.user.update({ where: { id: existingAdmin.id }, data: { password: hashedPassword } });
    console.log(`🔑 Admin password updated for ${adminEmail}. Remove ADMIN_ROTATE_PASSWORD from .env now.`);
  } else {
    const hashedPassword = await bcrypt.hash(adminPassword as string, 12);
    const admin = await prisma.user.create({
      data: {
        email: adminEmail as string,
        password: hashedPassword,
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
    console.log(`✅ Admin user created: ${admin.email} (role: ${admin.role})`);
  }

  console.log("🌱 Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e instanceof Error ? e.message : "unknown error");
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });