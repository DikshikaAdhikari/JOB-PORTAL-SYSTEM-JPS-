import { Router, Request, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest } from "../../types/index.js";

const settingsRouter = Router();

export interface AppearanceSettings {
  themeMode: "light" | "dark" | "system";
  primaryColor: string;
  accentColor: string;
  secondaryAccent: string;
  backgroundColor: string;
  cardColor: string;
  textColor: string;
  fontSize: "small" | "medium" | "large";
  fontFamily: "Inter" | "Poppins" | "Satoshi" | "system";
  borderRadius: "sm" | "md" | "lg" | "xl" | "none";
  highContrast: boolean;
  reducedMotion: boolean;
  compactDensity: boolean;
}

const DEFAULT_SETTINGS: AppearanceSettings = {
  themeMode: "light",
  primaryColor: "#172554", // Deep Navy Blue
  accentColor: "#3B82F6",  // Soft Blue
  secondaryAccent: "#8B5CF6", // Soft Violet
  backgroundColor: "#F8FAFC", // Soft Off-White
  cardColor: "#FFFFFF",    // Pure White
  textColor: "#1E293B",    // Dark Slate
  fontSize: "medium",
  fontFamily: "Inter",
  borderRadius: "lg",
  highContrast: false,
  reducedMotion: false,
  compactDensity: false,
};

// GET /api/settings/appearance - Public: get active platform appearance settings
settingsRouter.get("/appearance", async (_req: Request, res: Response): Promise<void> => {
  try {
    const settingRecord = await prisma.systemSetting.findUnique({
      where: { key: "appearance" },
    });

    if (!settingRecord || !settingRecord.value) {
      res.json({ success: true, data: DEFAULT_SETTINGS, isDefault: true });
      return;
    }

    const merged = { ...DEFAULT_SETTINGS, ...(settingRecord.value as object) };
    res.json({ success: true, data: merged, isDefault: false, updatedAt: settingRecord.updatedAt });
  } catch (error) {
    console.error("[SettingsRouter] GET /appearance error:", error);
    res.json({ success: true, data: DEFAULT_SETTINGS, fallback: true });
  }
});

// PUT /api/settings/appearance - Admin only: update platform appearance settings
settingsRouter.put(
  "/appearance",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("ADMIN")(req as AuthenticatedRequest, res, next),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const incoming = req.body;
      if (!incoming || typeof incoming !== "object") {
        res.status(400).json({ success: false, message: "Invalid settings payload" });
        return;
      }

      // Merge with default values to prevent partial data corruption
      const existing = await prisma.systemSetting.findUnique({
        where: { key: "appearance" },
      });

      const currentValues = existing?.value ? (existing.value as object) : DEFAULT_SETTINGS;
      const updatedValues: AppearanceSettings = {
        ...DEFAULT_SETTINGS,
        ...currentValues,
        ...incoming,
      };

      const record = await prisma.systemSetting.upsert({
        where: { key: "appearance" },
        create: {
          key: "appearance",
          value: updatedValues as any,
        },
        update: {
          value: updatedValues as any,
        },
      });

      res.json({
        success: true,
        message: "Appearance & Customization settings saved successfully",
        data: record.value,
        updatedAt: record.updatedAt,
      });
    } catch (error) {
      console.error("[SettingsRouter] PUT /appearance error:", error);
      res.status(500).json({ success: false, message: "Failed to save appearance settings" });
    }
  }
);

// POST /api/settings/appearance/reset - Admin only: reset to default appearance settings
settingsRouter.post(
  "/appearance/reset",
  (req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next),
  (req, res, next) => authorizeRoles("ADMIN")(req as AuthenticatedRequest, res, next),
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const record = await prisma.systemSetting.upsert({
        where: { key: "appearance" },
        create: {
          key: "appearance",
          value: DEFAULT_SETTINGS as any,
        },
        update: {
          value: DEFAULT_SETTINGS as any,
        },
      });

      res.json({
        success: true,
        message: "Appearance settings restored to system defaults",
        data: record.value,
      });
    } catch (error) {
      console.error("[SettingsRouter] POST /appearance/reset error:", error);
      res.status(500).json({ success: false, message: "Failed to reset settings" });
    }
  }
);

export default settingsRouter;
