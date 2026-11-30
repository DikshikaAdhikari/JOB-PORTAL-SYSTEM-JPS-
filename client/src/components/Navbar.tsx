import React, { useState } from "react";
import NotificationBell from "./NotificationBell";
import {
  Briefcase,
  Menu,
  X,
  PlusCircle,
  User,
  LogOut,
  LayoutDashboard,
  Sun,
  Moon,
  Bell,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  userSession: { role: string; name: string } | null;
  onLogout: () => void;
  onOpenPostJob: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  userSession,
  onLogout,
  onOpenPostJob,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { settings, toggleThemeMode } = useTheme();

  const handleNavClick = (view: string) => {
    onNavigate(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getDashboardPath = (role: string) => {
    if (role === "CANDIDATE") return "candidate-dashboard";
    if (role === "RECRUITER") return "recruiter-dashboard";
    if (role === "ADMIN") return "admin-dashboard";
    return "home";
  };

  const isDarkMode = settings.themeMode === "dark";

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div className="flex items-center gap-8">
            <button
              onClick={() => handleNavClick("home")}
              className="flex items-center gap-2.5 text-left cursor-pointer focus:outline-none group"
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs transition transform group-hover:scale-105"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <Briefcase size={18} />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center">
                  JPS<span style={{ color: settings.accentColor }}>.</span>
                </span>
                <span className="text-[10px] text-slate-400 -mt-1 font-medium tracking-wide">
                  Job Portal System
                </span>
              </div>
            </button>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1.5">
              <button
                onClick={() => handleNavClick("home")}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  currentView === "home"
                    ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                Home
              </button>
              <button
                onClick={() => handleNavClick("find-jobs")}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  currentView === "find-jobs"
                    ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                Find Jobs
              </button>
            </nav>
          </div>

          {/* Right Action Items */}
          <div className="hidden md:flex items-center gap-3">
            {/* Quick Theme Switcher Button */}
            <button
              type="button"
              onClick={toggleThemeMode}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle Theme Mode"
            >
              {isDarkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-slate-600" />}
            </button>

            {userSession ? (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => handleNavClick(getDashboardPath(userSession.role))}
                  style={{ backgroundColor: settings.primaryColor }}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white rounded-xl shadow-xs hover:opacity-90 transition cursor-pointer"
                >
                  <LayoutDashboard size={14} />
                  <span>Dashboard</span>
                </button>

                {userSession.role === "RECRUITER" && (
                  <button
                    onClick={onOpenPostJob}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <PlusCircle size={14} style={{ color: settings.accentColor }} />
                    <span>Post Job</span>
                  </button>
                )}

                <NotificationBell
                  onViewAll={() => handleNavClick("notifications")}
                  onOpenLink={(link) => handleNavClick(link)}
                />

                <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                  <User size={13} className="text-slate-500" />
                  <span className="font-semibold">{userSession.name}</span>
                  <span className="text-[10px] text-slate-400 uppercase font-mono font-bold">
                    ({userSession.role})
                  </span>
                </div>

                <button
                  onClick={onLogout}
                  title="Sign Out"
                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition cursor-pointer"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleNavClick("login")}
                  className={`px-3.5 py-1.5 text-sm font-semibold rounded-xl transition cursor-pointer ${
                    currentView === "login"
                      ? "text-blue-600 font-bold bg-blue-50 dark:bg-blue-950/40"
                      : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => handleNavClick("register")}
                  style={{ backgroundColor: settings.primaryColor }}
                  className="px-4 py-2 text-sm font-bold text-white rounded-xl shadow-xs hover:opacity-90 transition cursor-pointer"
                >
                  Register
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button & Quick Theme Toggle */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleThemeMode}
              className="p-2 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle Theme Mode"
            >
              {isDarkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 focus:outline-none cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2">
          <button
            onClick={() => handleNavClick("home")}
            className="w-full text-left px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Home
          </button>
          <button
            onClick={() => handleNavClick("find-jobs")}
            className="w-full text-left px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Find Jobs
          </button>

          {userSession ? (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <button
                onClick={() => handleNavClick(getDashboardPath(userSession.role))}
                className="w-full text-left px-3.5 py-2 rounded-xl text-sm font-bold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer flex items-center gap-2"
              >
                <LayoutDashboard size={16} />
                <span>My Dashboard ({userSession.role})</span>
              </button>
              <button
                onClick={() => handleNavClick("notifications")}
                className="w-full text-left px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-2"
              >
                <Bell size={16} className="text-blue-600" />
                <span>Notifications</span>
              </button>
              {userSession.role === "RECRUITER" && (
                <button
                  onClick={() => {
                    onOpenPostJob();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-2"
                >
                  <PlusCircle size={16} className="text-blue-600" />
                  <span>Post a Job</span>
                </button>
              )}
              <button
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3.5 py-2 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer flex items-center gap-2"
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
              <button
                onClick={() => handleNavClick("login")}
                className="w-full py-2.5 text-center text-sm font-semibold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => handleNavClick("register")}
                style={{ backgroundColor: settings.primaryColor }}
                className="w-full py-2.5 text-center text-sm font-bold text-white rounded-xl cursor-pointer"
              >
                Register
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;