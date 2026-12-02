import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { env } from "./config/env.js";
import apiRouter from "./routes/index.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

// CLIENT_URL may hold one origin or several, separated by commas or whitespace
// (e.g. "http://localhost:5173,https://jps.example.com").
const DEFAULT_PRODUCTION_ORIGINS = ["https://job-portal-system-jps-murex.vercel.app"];
const allowedOrigins = Array.from(
  new Set([
    ...env.CLIENT_URL.split(/[\s,]+/)
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter((origin) => origin.length > 0),
    ...DEFAULT_PRODUCTION_ORIGINS,
  ])
);

// --- Middleware ---
app.use(
  cors({
    origin: (origin, callback) => {
      // Requests without an Origin header (Postman, curl, server-to-server) are allowed.
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  })
);

// Basic security headers (no extra package needed).
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// --- Routes ---
app.get("/", (_req, res) => {
  res.json({ message: "JPS Backend is running 🚀" });
});

app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok", time: new Date().toISOString() });
});

app.use("/api", apiRouter);

// --- 404 Handler ---
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// --- Error Handler ---
// Without this, a malformed JSON body makes Express answer with an HTML error page,
// which the frontend cannot read. Every error is returned as JSON instead.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const error = err as { type?: string; status?: number; statusCode?: number } | null;

  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ success: false, message: "Request body is not valid JSON" });
    return;
  }
  if (error?.type === "entity.too.large") {
    res.status(413).json({ success: false, message: "Request body is too large" });
    return;
  }

  console.error("[Server] Unhandled error:", err);
  res.status(500).json({ success: false, message: "Internal server error" });
});

process.on("unhandledRejection", (reason) => {
  console.error("[Server] Unhandled promise rejection:", reason);
});

// --- Start Server ---
app.listen(env.PORT, () => {
  console.log(`✅ JPS Backend running on http://localhost:${env.PORT}`);
  console.log(`📡 API base URL: http://localhost:${env.PORT}/api`);
  console.log(`🌐 Allowed client origin(s): ${allowedOrigins.join(", ")}`);
});

export default app;