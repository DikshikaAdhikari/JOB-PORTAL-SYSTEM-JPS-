import React, { useState } from "react";
import { User, Building2, Eye, EyeOff, ArrowRight, AlertCircle, Briefcase, Globe } from "lucide-react";
import { apiPost } from "../lib/api.js";
import type { RegisterResponse } from "../lib/api.js";
import { useTheme } from "../context/ThemeContext";

interface RegisterPageProps {
  onRegisterSuccess: (session: { role: string; name: string; email: string }) => void;
  onNavigateLogin: () => void;
  onNavigateHome: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  onRegisterSuccess,
  onNavigateLogin,
  onNavigateHome,
}) => {
  const [role, setRole] = useState<"Candidate" | "Recruiter">("Candidate");

  // Common fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Candidate specific fields
  const [targetTitle, setTargetTitle] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Mid-level (3-5 yrs)");
  const [portfolioUrl, setPortfolioUrl] = useState("");

  // Recruiter specific fields
  const [companyName, setCompanyName] = useState("");
  const [companySize, setCompanySize] = useState("50-250 employees");
  const [industry, setIndustry] = useState("Software & Cloud SaaS");
  const [recruiterPosition, setRecruiterPosition] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [policyModal, setPolicyModal] = useState<"terms" | "privacy" | null>(null);
  const { settings } = useTheme();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setError("Please provide a valid email address.");
      return;
    }

    if (role === "Candidate" && !targetTitle.trim()) {
      setError("Please specify your desired job title or primary skill.");
      return;
    }

    if (role === "Recruiter" && (!companyName.trim() || !recruiterPosition.trim())) {
      setError("Please fill out your company name and your role at the company.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    if (!agreeTerms) {
      setError("Please agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setIsLoading(true);

    try {
      const candidateBio = [
        targetTitle.trim(),
        portfolioUrl.trim() ? `Portfolio: ${portfolioUrl.trim()}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const result = await apiPost<RegisterResponse>("/auth/register", {
        email,
        password,
        role: role.toUpperCase(),
        name: fullName,
        // Candidate fields
        ...(role === "Candidate" ? { bio: candidateBio, skills: experienceLevel } : {}),
        // Recruiter fields
        ...(role === "Recruiter"
          ? { companyName, position: recruiterPosition }
          : {}),
      });

      if (result.success && result.data) {
        const { user } = result.data;
        onRegisterSuccess({
          name: user.name,
          role: user.role,
          email: user.email,
        });
      } else {
        setError(result.message || "Registration failed. Please try again.");
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Registration failed";
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-[#0b0f19] transition-colors">
      <div className="max-w-xl w-full space-y-6 bg-white dark:bg-slate-900 p-8 sm:p-10 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl relative">
        {/* Brand header */}
        <div className="text-center">
          <button
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 mb-3 group cursor-pointer focus:outline-none"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md transition transform group-hover:scale-105"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Briefcase size={20} />
            </div>
            <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              JPS<span style={{ color: settings.accentColor }}>.</span>
            </span>
          </button>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Create your account
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Join the platform designed for genuine skill-matching
          </p>
        </div>

        {/* Role Selector Toggle */}
        <div className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center gap-2 border border-slate-200/80 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setRole("Candidate")}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              role === "Candidate"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <User size={16} className={role === "Candidate" ? "text-blue-600 dark:text-blue-400" : "text-slate-400"} />
            <span>I'm a Candidate (Job Seeker)</span>
          </button>

          <button
            type="button"
            onClick={() => setRole("Recruiter")}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              role === "Recruiter"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Building2 size={16} className={role === "Recruiter" ? "text-blue-600 dark:text-blue-400" : "text-slate-400"} />
            <span>I'm a Recruiter (Employer)</span>
          </button>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleRegister} className="space-y-4">
          {/* Full Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Full Legal Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Maya Tamang"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {role === "Candidate" ? "Personal Email" : "Work / Corporate Email"} <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === "Candidate" ? "maya@example.com" : "maya@company.com"}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* DYNAMIC FIELDS: CANDIDATE */}
          {role === "Candidate" && (
            <div className="space-y-3.5 p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Target Role / Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={targetTitle}
                    onChange={(e) => setTargetTitle(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Years of Experience
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                  >
                    <option value="Entry-level (0-2 yrs)">Entry-level (0-2 yrs)</option>
                    <option value="Mid-level (3-5 yrs)">Mid-level (3-5 yrs)</option>
                    <option value="Senior (5-8 yrs)">Senior (5-8 yrs)</option>
                    <option value="Lead / Staff (8+ yrs)">Lead / Staff (8+ yrs)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  GitHub, Portfolio, or LinkedIn Profile URL
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Globe size={15} />
                  </div>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://github.com/yourhandle"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* DYNAMIC FIELDS: RECRUITER */}
          {role === "Recruiter" && (
            <div className="space-y-3.5 p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Company Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Northwind Systems"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Your Title / Department <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={recruiterPosition}
                    onChange={(e) => setRecruiterPosition(e.target.value)}
                    placeholder="e.g. Head of Talent Acquisition"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Primary Industry
                  </label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                  >
                    <option value="Software & Cloud SaaS">Software & Cloud SaaS</option>
                    <option value="Fintech & Web Architecture">Fintech & Web Architecture</option>
                    <option value="AI & Machine Learning">AI & Machine Learning</option>
                    <option value="Design & Creative Tech">Design & Creative Tech</option>
                    <option value="E-Commerce & Retail">E-Commerce & Retail</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Company Size
                  </label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                  >
                    <option value="1-20 employees (Seed)">1-20 employees (Seed)</option>
                    <option value="20-50 employees (Startup)">20-50 employees (Startup)</option>
                    <option value="50-250 employees">50-250 employees</option>
                    <option value="250-1,000 employees">250-1,000 employees</option>
                    <option value="1,000+ employees (Enterprise)">1,000+ employees (Enterprise)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Password (min. 6 chars) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Terms checkbox */}
          <div className="pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
              />
              <span className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                I agree to the{" "}
                <button
                  type="button"
                  onClick={() => setPolicyModal("terms")}
                  className="text-blue-600 dark:text-blue-400 underline font-semibold cursor-pointer"
                >
                  Terms of Service
                </button>
                ,{" "}
                <button
                  type="button"
                  onClick={() => setPolicyModal("privacy")}
                  className="text-blue-600 dark:text-blue-400 underline font-semibold cursor-pointer"
                >
                  Privacy Policy
                </button>
                , and account access policies.
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{ backgroundColor: settings.primaryColor }}
            className="w-full mt-3 py-3 px-4 hover:opacity-95 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
          >
            {isLoading ? (
              <span>Creating your account...</span>
            ) : (
              <>
                <span>Complete {role} Registration</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Switch to login */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Already have an account?{" "}
            <button
              onClick={onNavigateLogin}
              className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Sign In
            </button>
          </p>
        </div>
      </div>

      {policyModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPolicyModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {policyModal === "terms" ? "Terms of Service" : "Privacy Policy"}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {policyModal === "terms"
                ? "By registering on JPS, you agree to provide accurate account details, post or apply to genuine roles, and follow platform conduct guidelines."
                : "Your account credentials are encrypted, and uploaded CVs are shared only with recruiters for the jobs you apply to via private, short-lived links."}
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegisterPage;
