import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable "${name}". Add it to backend/.env (see backend/.env.example).`
    );
  }
  return value;
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value : fallback;
}

const JWT_SECRET = required("JWT_SECRET");
const JWT_REFRESH_SECRET = required("JWT_REFRESH_SECRET");

if (JWT_SECRET.length < 32 || JWT_REFRESH_SECRET.length < 32) {
  console.warn("[env] A JWT secret is shorter than 32 characters. Use a long random value (see .env.example).");
}
if (JWT_SECRET === JWT_REFRESH_SECRET) {
  console.warn("[env] JWT_SECRET and JWT_REFRESH_SECRET are identical. Use two different random values.");
}

const PORT = Number(optional("PORT", "5000"));
if (!Number.isInteger(PORT) || PORT <= 0) {
  throw new Error('Environment variable "PORT" must be a positive integer.');
}

export const env = {
  NODE_ENV: optional("NODE_ENV", "development"),
  PORT,
  DATABASE_URL: required("DATABASE_URL"),
  JWT_SECRET,
  JWT_REFRESH_SECRET,
  JWT_EXPIRES_IN: optional("JWT_EXPIRES_IN", "15m"),
  JWT_REFRESH_EXPIRES_IN: optional("JWT_REFRESH_EXPIRES_IN", "7d"),
  CLIENT_URL: optional("CLIENT_URL", "http://localhost:5173"),
} as const;