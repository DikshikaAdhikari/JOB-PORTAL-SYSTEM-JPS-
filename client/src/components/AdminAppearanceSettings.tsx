import React, { useState } from "react";
import {
  Sun,
  Moon,
  Laptop,
  Palette,
  Type,
  Eye,
  RotateCcw,
  Save,
  Check,
  Briefcase,
  MapPin,
  Sparkles,
  Sliders,
  CheckCircle2,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const PRESET_PALETTES = [
  {
    name: "Deep Navy & Soft Blue (Official)",
    primary: "#172554",
    accent: "#3B82F6",
    secondary: "#8B5CF6",
    bg: "#F8FAFC",
    card: "#FFFFFF",
    text: "#1E293B",
  },
  {
    name: "Midnight Indigo & Violet",
    primary: "#1E1B4B",
    accent: "#6366F1",
    secondary: "#A855F7",
    bg: "#F5F3FF",
    card: "#FFFFFF",
    text: "#1E1B4B",
  },
  {
    name: "Emerald Green & Teal",
    primary: "#064E3B",
    accent: "#10B981",
    secondary: "#14B8A6",
    bg: "#F0FDF4",
    card: "#FFFFFF",
    text: "#064E3B",
  },
  {
    name: "Executive Slate & Cyan",
    primary: "#0F172A",
    accent: "#0EA5E9",
    secondary: "#64748B",
    bg: "#F8FAFC",
    card: "#FFFFFF",
    text: "#0F172A",
  },
  {
    name: "Crimson Bold & Coral",
    primary: "#881337",
    accent: "#F43F5E",
    secondary: "#FB7185",
    bg: "#FFF1F2",
    card: "#FFFFFF",
    text: "#4C0519",
  },
];

export const AdminAppearanceSettings: React.FC = () => {
  const {
    settings,
    previewSettings,
    saveSettings,
    resetSettings,
    isSaving,
    isDirty,
  } = useTheme();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleModeChange = (mode: "light" | "dark" | "system") => {
    previewSettings({ themeMode: mode });
  };

  const handlePresetSelect = (preset: (typeof PRESET_PALETTES)[0]) => {
    previewSettings({
      primaryColor: preset.primary,
      accentColor: preset.accent,
      secondaryAccent: preset.secondary,
      backgroundColor: preset.bg,
      cardColor: preset.card,
      textColor: preset.text,
    });
  };

  const handleSave = async () => {
    const ok = await saveSettings();
    if (ok) {
      showToast("Appearance settings saved and applied across the entire portal!");
    } else {
      showToast("Failed to save settings to server.");
    }
  };

  const handleReset = async () => {
    if (window.confirm("Reset all appearance settings back to official JPS defaults?")) {
      await resetSettings();
      showToast("Settings reset to defaults.");
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl bg-emerald-600 text-white flex items-center gap-2.5 text-sm font-semibold border border-emerald-400">
          <CheckCircle2 size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Palette size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Appearance & Customization
                {isDirty && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                    Unsaved Preview
                  </span>
                )}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Personalize theme colors, typography, sizing, and accessibility for all platform users.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw size={16} />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            style={{ backgroundColor: settings.primaryColor }}
            className="px-5 py-2 text-sm font-semibold text-white rounded-xl shadow-md hover:opacity-95 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Save & Apply Settings
          </button>
        </div>
      </div>

      {/* Grid: Settings Controls vs Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Column (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Theme Mode Switcher */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sun size={18} className="text-blue-600 dark:text-blue-400" />
              Theme Display Mode
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select the global presentation mode or respect user operating system settings.
            </p>

            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "light", label: "Light Mode", icon: Sun, desc: "Clean off-white background" },
                { id: "dark", label: "Dark Mode", icon: Moon, desc: "Ultra-dark high contrast" },
                { id: "system", label: "System Sync", icon: Laptop, desc: "Adapts to device settings" },
              ].map((m) => {
                const IconComponent = m.icon;
                const active = settings.themeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeChange(m.id as any)}
                    className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 cursor-pointer ${
                      active
                        ? "border-blue-600 dark:border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <IconComponent size={20} className={active ? "text-blue-600 dark:text-blue-400" : "text-slate-400"} />
                      {active && <Check size={16} className="text-blue-600 dark:text-blue-400" />}
                    </div>
                    <div>
                      <div className="font-semibold text-sm">{m.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{m.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Theme Color Presets & Custom Pickers */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Palette size={18} className="text-blue-600 dark:text-blue-400" />
              Primary Theme Colors
            </h3>

            {/* Presets */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">
                Curated Brand Palettes
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PRESET_PALETTES.map((preset) => {
                  const isSelected = settings.primaryColor.toLowerCase() === preset.primary.toLowerCase();
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handlePresetSelect(preset)}
                      className={`p-3 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                        isSelected
                          ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-blue-500/30"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex -space-x-1">
                          <span
                            className="w-5 h-5 rounded-full border border-white dark:border-slate-900 shadow-xs"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-white dark:border-slate-900 shadow-xs"
                            style={{ backgroundColor: preset.accent }}
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-white dark:border-slate-900 shadow-xs"
                            style={{ backgroundColor: preset.secondary }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{preset.name}</span>
                      </div>
                      {isSelected && <Check size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Hex Pickers */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-3">
                Fine-tune Hex Codes
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium block mb-1">
                    Primary Brand Color
                  </span>
                  <div className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    <input
                      type="color"
                      value={settings.primaryColor}
                      onChange={(e) => previewSettings({ primaryColor: e.target.value })}
                      className="w-7 h-7 rounded border-0 cursor-pointer p-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={settings.primaryColor}
                      onChange={(e) => previewSettings({ primaryColor: e.target.value })}
                      className="text-xs font-mono font-bold uppercase w-full bg-transparent text-slate-800 dark:text-slate-200 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium block mb-1">
                    Accent Color
                  </span>
                  <div className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    <input
                      type="color"
                      value={settings.accentColor}
                      onChange={(e) => previewSettings({ accentColor: e.target.value })}
                      className="w-7 h-7 rounded border-0 cursor-pointer p-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={settings.accentColor}
                      onChange={(e) => previewSettings({ accentColor: e.target.value })}
                      className="text-xs font-mono font-bold uppercase w-full bg-transparent text-slate-800 dark:text-slate-200 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium block mb-1">
                    Secondary Accent
                  </span>
                  <div className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    <input
                      type="color"
                      value={settings.secondaryAccent}
                      onChange={(e) => previewSettings({ secondaryAccent: e.target.value })}
                      className="w-7 h-7 rounded border-0 cursor-pointer p-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={settings.secondaryAccent}
                      onChange={(e) => previewSettings({ secondaryAccent: e.target.value })}
                      className="text-xs font-mono font-bold uppercase w-full bg-transparent text-slate-800 dark:text-slate-200 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Typography & Sizing */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Type size={18} className="text-blue-600 dark:text-blue-400" />
              Typography & Scale
            </h3>

            {/* Font Family */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">
                Font Family
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: "Inter", label: "Inter", desc: "Modern & Clean" },
                  { id: "Poppins", label: "Poppins", desc: "Friendly & Geo" },
                  { id: "Satoshi", label: "Satoshi", desc: "Editorial Neo" },
                  { id: "system", label: "System UI", desc: "Native OS" },
                ].map((f) => {
                  const active = settings.fontFamily === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => previewSettings({ fontFamily: f.id as any })}
                      className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                        active
                          ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold ring-1 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <div className="text-sm font-semibold">{f.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{f.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Size Scale */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">
                Base Font Size
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "small", label: "Small (14px)", desc: "Compact reading" },
                  { id: "medium", label: "Medium (16px)", desc: "Default optimal" },
                  { id: "large", label: "Large (18px)", desc: "High readability" },
                ].map((s) => {
                  const active = settings.fontSize === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => previewSettings({ fontSize: s.id as any })}
                      className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                        active
                          ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold ring-1 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <div className="text-sm font-semibold">{s.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{s.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Border Radius */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">
                Card & Button Corner Radius
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { id: "none", label: "Sharp" },
                  { id: "sm", label: "6px" },
                  { id: "md", label: "10px" },
                  { id: "lg", label: "14px (Std)" },
                  { id: "xl", label: "20px" },
                ].map((r) => {
                  const active = settings.borderRadius === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => previewSettings({ borderRadius: r.id as any })}
                      className={`p-2.5 rounded-lg border text-center transition cursor-pointer text-xs ${
                        active
                          ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold ring-1 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Accessibility & Layout Preferences */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders size={18} className="text-blue-600 dark:text-blue-400" />
              Accessibility & Density
            </h3>

            <div className="space-y-3">
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">High Contrast Mode</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Boosts element contrast and borders for enhanced visibility.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => previewSettings({ highContrast: e.target.checked })}
                  className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">Reduced Motion</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Minimizes animations, tickers, and marquee movements.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reducedMotion}
                  onChange={(e) => previewSettings({ reducedMotion: e.target.checked })}
                  className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">Compact Density</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Tightens component padding for dense enterprise data views.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.compactDensity}
                  onChange={(e) => previewSettings({ compactDensity: e.target.checked })}
                  className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Live Preview Column (5 cols) */}
        <div className="lg:col-span-5 sticky top-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Eye size={15} className="text-blue-500" />
              Live Platform Preview
            </span>
            <span className="text-[11px] text-slate-500 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-md">
              Updates in real-time
            </span>
          </div>

          {/* Interactive Mockup Container */}
          <div
            className="rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden p-6 space-y-6 transition-all"
            style={{
              backgroundColor: settings.themeMode === "dark" ? "#0b0f19" : settings.backgroundColor,
              color: settings.themeMode === "dark" ? "#f8fafc" : settings.textColor,
            }}
          >
            {/* Mock Navigation Bar */}
            <div
              className="p-3.5 rounded-xl shadow-xs border flex items-center justify-between"
              style={{
                backgroundColor: settings.themeMode === "dark" ? "#111827" : settings.cardColor,
                borderColor: settings.themeMode === "dark" ? "#1f2937" : "#e2e8f0",
                borderRadius: "calc(var(--card-radius) - 2px)",
              }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-xs"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  J
                </div>
                <span className="font-bold text-sm tracking-tight">JobPortal</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500">Find Jobs</span>
                <span
                  className="text-[10px] font-bold px-2 py-1 rounded-md text-white"
                  style={{ backgroundColor: settings.accentColor }}
                >
                  Post Job
                </span>
              </div>
            </div>

            {/* Mock Stat Card */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className="p-4 border shadow-xs"
                style={{
                  backgroundColor: settings.themeMode === "dark" ? "#111827" : settings.cardColor,
                  borderColor: settings.themeMode === "dark" ? "#1f2937" : "#e2e8f0",
                  borderRadius: "var(--card-radius)",
                }}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Total Jobs</span>
                  <Briefcase size={14} style={{ color: settings.accentColor }} />
                </div>
                <div className="text-xl font-bold tracking-tight">1,248</div>
                <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
                  ↑ 12% from last week
                </span>
              </div>

              <div
                className="p-4 border shadow-xs"
                style={{
                  backgroundColor: settings.themeMode === "dark" ? "#111827" : settings.cardColor,
                  borderColor: settings.themeMode === "dark" ? "#1f2937" : "#e2e8f0",
                  borderRadius: "var(--card-radius)",
                }}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Applications</span>
                  <Sparkles size={14} style={{ color: settings.secondaryAccent }} />
                </div>
                <div className="text-xl font-bold tracking-tight">3,892</div>
                <span className="text-[10px] text-blue-600 font-semibold flex items-center gap-1 mt-1">
                  Active recruiters hiring
                </span>
              </div>
            </div>

            {/* Mock Job Listing Card */}
            <div
              className="p-5 border shadow-sm space-y-3"
              style={{
                backgroundColor: settings.themeMode === "dark" ? "#111827" : settings.cardColor,
                borderColor: settings.themeMode === "dark" ? "#1f2937" : "#e2e8f0",
                borderRadius: "var(--card-radius)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-xs shadow-sm"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    TN
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      Lead Full-Stack Architect
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">TechNova Innovations</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  Open Listing
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap pt-1">
                <span className="flex items-center gap-1">
                  <MapPin size={12} /> Kathmandu, Nepal
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">$85,000 - $110,000 / yr</span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px]">Full-time</span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                We are searching for a talented software engineer with strong TypeScript, React, and Node.js skills to join our core infrastructure team.
              </p>

              {/* Action Buttons in Mockup */}
              <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 font-medium">Posted 2 hours ago</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    style={{
                      backgroundColor: settings.accentColor,
                      color: "#FFFFFF",
                    }}
                    className="px-3.5 py-1.5 text-xs font-bold rounded-lg shadow-xs hover:opacity-95 transition"
                  >
                    Apply Now
                  </button>
                </div>
              </div>
            </div>

            {/* Design Spec Summary */}
            <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span>Font Family:</span>
                <span className="font-bold text-slate-900 dark:text-white">{settings.fontFamily}</span>
              </div>
              <div className="flex justify-between">
                <span>Base Size:</span>
                <span className="font-bold text-slate-900 dark:text-white">{settings.fontSize}</span>
              </div>
              <div className="flex justify-between">
                <span>Border Radius:</span>
                <span className="font-bold text-slate-900 dark:text-white">{settings.borderRadius}</span>
              </div>
              <div className="flex justify-between">
                <span>Primary Color:</span>
                <span className="font-bold text-slate-900 dark:text-white">{settings.primaryColor}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAppearanceSettings;
