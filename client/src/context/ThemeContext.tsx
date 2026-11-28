import React, { createContext, useContext, useState, useEffect } from "react";
import { apiRequest, authStorage } from "../lib/api";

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

export const DEFAULT_APPEARANCE: AppearanceSettings = {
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

interface ThemeContextType {
  settings: AppearanceSettings;
  previewSettings: (newSettings: Partial<AppearanceSettings>) => void;
  saveSettings: (newSettings?: Partial<AppearanceSettings>) => Promise<boolean>;
  resetSettings: () => Promise<void>;
  toggleThemeMode: () => void;
  isSaving: boolean;
  isDirty: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = "jps_appearance_settings";

function applyToDOM(cfg: AppearanceSettings) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  // 1. Theme mode
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = cfg.themeMode === "dark" || (cfg.themeMode === "system" && prefersDark);
  if (isDark) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  // 2. Colors
  root.style.setProperty("--primary-color", cfg.primaryColor);
  root.style.setProperty("--accent-color", cfg.accentColor);
  root.style.setProperty("--secondary-accent", cfg.secondaryAccent);
  
  if (isDark) {
    root.style.setProperty("--bg-color", "#0b0f19");
    root.style.setProperty("--card-color", "#111827");
    root.style.setProperty("--text-color", "#f8fafc");
  } else {
    root.style.setProperty("--bg-color", cfg.backgroundColor || "#f8fafc");
    root.style.setProperty("--card-color", cfg.cardColor || "#ffffff");
    root.style.setProperty("--text-color", cfg.textColor || "#1e293b");
  }

  // 3. Font Family
  const fontMap: Record<string, string> = {
    Inter: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    Poppins: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
    Satoshi: "'Satoshi', -apple-system, BlinkMacSystemFont, sans-serif",
    system: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  };
  root.style.setProperty("--font-main", fontMap[cfg.fontFamily] || fontMap.Inter);

  // 4. Font Size
  const sizeMap: Record<string, string> = {
    small: "14px",
    medium: "16px",
    large: "18px",
  };
  root.style.setProperty("--font-size-base", sizeMap[cfg.fontSize] || "16px");

  // 5. Border Radius
  const radiusMap: Record<string, string> = {
    none: "0px",
    sm: "6px",
    md: "10px",
    lg: "14px",
    xl: "20px",
  };
  root.style.setProperty("--card-radius", radiusMap[cfg.borderRadius] || "14px");

  // 6. Accessibility & Preferences attributes
  root.setAttribute("data-contrast", cfg.highContrast ? "high" : "normal");
  root.setAttribute("data-motion", cfg.reducedMotion ? "reduced" : "normal");
  root.setAttribute("data-density", cfg.compactDensity ? "compact" : "normal");
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppearanceSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged = { ...DEFAULT_APPEARANCE, ...parsed };
        applyToDOM(merged);
        return merged;
      }
    } catch {
      // Fallback
    }
    applyToDOM(DEFAULT_APPEARANCE);
    return DEFAULT_APPEARANCE;
  });

  const [savedBaseline, setSavedBaseline] = useState<AppearanceSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = JSON.stringify(settings) !== JSON.stringify(savedBaseline);

  // Fetch from backend on load
  useEffect(() => {
    const fetchRemoteSettings = async () => {
      try {
        const res = await apiRequest<{ success: boolean; data: AppearanceSettings }>("/settings/appearance");
        if (res.success && res.data) {
          const merged = { ...DEFAULT_APPEARANCE, ...res.data };
          setSettings(merged);
          setSavedBaseline(merged);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          applyToDOM(merged);
        }
      } catch (err) {
        console.warn("Using offline / local appearance settings:", err);
      }
    };

    fetchRemoteSettings();
  }, []);

  // System dark mode listener
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      if (settings.themeMode === "system") {
        applyToDOM(settings);
      }
    };
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, [settings]);

  const previewSettings = (newSettings: Partial<AppearanceSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    applyToDOM(updated);
  };

  const saveSettings = async (overrideSettings?: Partial<AppearanceSettings>): Promise<boolean> => {
    setIsSaving(true);
    const toSave = { ...settings, ...(overrideSettings || {}) };
    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<{ success: boolean; message: string; data: AppearanceSettings }>(
        "/settings/appearance",
        {
          method: "PUT",
          body: toSave,
          token,
        }
      );

      if (res.success) {
        setSettings(toSave);
        setSavedBaseline(toSave);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
        applyToDOM(toSave);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to save appearance settings to server, saving locally:", err);
      // Fallback to local save
      setSettings(toSave);
      setSavedBaseline(toSave);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      applyToDOM(toSave);
      return true;
    } finally {
      setIsSaving(false);
    }
  };

  const resetSettings = async () => {
    try {
      const token = authStorage.getAccessToken();
      await apiRequest("/settings/appearance/reset", {
        method: "POST",
        token,
      });
    } catch {
      // Local fallback
    }
    setSettings(DEFAULT_APPEARANCE);
    setSavedBaseline(DEFAULT_APPEARANCE);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_APPEARANCE));
    applyToDOM(DEFAULT_APPEARANCE);
  };

  const toggleThemeMode = () => {
    const nextMode = settings.themeMode === "light" ? "dark" : "light";
    previewSettings({ themeMode: nextMode });
    // Also auto-save light/dark toggle locally
    const updated = { ...settings, themeMode: nextMode };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  return (
    <ThemeContext.Provider
      value={{
        settings,
        previewSettings,
        saveSettings,
        resetSettings,
        toggleThemeMode,
        isSaving,
        isDirty,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
