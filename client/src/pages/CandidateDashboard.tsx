import React, { useState, useEffect, useMemo } from "react";
import {
  Home,
  Briefcase,
  FileCheck2,
  FileText,
  User,
  LogOut,
  Search,
  MapPin,
  Building2,
  Calendar,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  UploadCloud,
  Trash2,
  Save,
  TrendingUp,
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  Menu,
  X,
} from "lucide-react";
import { authStorage, apiRequest } from "../lib/api";
import { CV_ACCEPT, formatFileSize, openCv, validateCvFile } from "../lib/cv";

interface CandidateDashboardProps {
  userName: string;
  onBrowseJobs: () => void;
  onLogout: () => void;
  onApplyToJob?: (job: any) => void;
}

type TabType = "home" | "jobs" | "applications" | "saved" | "resume" | "profile";

export const CandidateDashboard: React.FC<CandidateDashboardProps> = ({
  userName,
  onLogout,
  onApplyToJob,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Candidate Data State
  const [applications, setApplications] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [savedJobs, setSavedJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Job Search & Filters State
  const [searchKeyword, setSearchKeyword] = useState("");
  const [filterLocation, setFilterLocation] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [selectedJobDetail, setSelectedJobDetail] = useState<any | null>(null);

  // Resume State (stored privately on Cloudinary; the browser only knows the file name)
  const [resumeData, setResumeData] = useState<{ fileName: string; uploadedAt: string | null } | null>(null);
  const [isUploadingResume, setIsUploadingResume] = useState(false);

  // Profile Edit Form State
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    bio: "",
    skills: "",
    education: "",
    experience: "",
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Selected Application for Details Modal
  const [viewAppDetail, setViewAppDetail] = useState<any | null>(null);

  // Show inline notification
  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Initial Data Fetching from Live Backend
  const loadData = async () => {
    try {
      setLoading(true);
      const token = authStorage.getAccessToken();
      if (!token) return;

      // 1. Fetch Candidate Profile
      const profileRes = await apiRequest<any>("/candidates/me", { token });
      if (profileRes.success && profileRes.data) {
        let parsedSkills = profileRes.data.skills || "";
        let parsedEducation = "";
        let parsedExperience = "";

        try {
          if (parsedSkills.startsWith("{") && parsedSkills.endsWith("}")) {
            const parsed = JSON.parse(parsedSkills);
            parsedSkills = parsed.skills || "";
            parsedEducation = parsed.education || "";
            parsedExperience = parsed.experience || "";
          }
        } catch {
          // Plain string
        }

        setProfileForm({
          name: profileRes.data.name || userName,
          phone: profileRes.data.phone || "",
          bio: profileRes.data.bio || "",
          skills: parsedSkills,
          education: parsedEducation,
          experience: parsedExperience,
        });

        setResumeData(
          profileRes.data.hasResume
            ? { fileName: profileRes.data.resumeName || "My CV", uploadedAt: profileRes.data.resumeUpdatedAt || null }
            : null
        );

        if (profileRes.data.savedJobs) {
          setSavedJobs(profileRes.data.savedJobs);
        }
      }

      // 2. Fetch User's Applications
      const appRes = await apiRequest<any>("/applications/me", { token });
      if (appRes.success && appRes.data) {
        setApplications(appRes.data);
      }

      // 3. Fetch All Open Jobs from Backend
      const jobsRes = await apiRequest<any>("/jobs?limit=100");
      if (jobsRes.success && jobsRes.data) {
        setJobs(jobsRes.data);
      }

      // 4. Fetch Saved Jobs
      const savedRes = await apiRequest<any>("/jobs/saved/my", { token });
      if (savedRes.success && savedRes.data) {
        setSavedJobs(savedRes.data);
      }
    } catch (err: any) {
      console.error("Failed to load candidate data:", err);
      showNotice(err?.message || "Could not load dashboard data. Please refresh.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle Apply Job
  const handleApply = async (jobId: string, jobTitle: string) => {
    try {
      const token = authStorage.getAccessToken();
      if (!token) {
        showNotice("Please sign in as a candidate to apply", "error");
        return;
      }

      // Applying needs a CV and an optional cover letter, so the shared apply window handles it.
      const matchedJob = jobs.find((j) => j.id === jobId);
      if (onApplyToJob && matchedJob) {
        setSelectedJobDetail(null);
        onApplyToJob(matchedJob);
        return;
      }
      showNotice(`Could not open the application form for ${jobTitle}.`, "error");
    } catch (err: any) {
      showNotice(err.message || "Failed to apply for job", "error");
    }
  };

  // Toggle Save Job
  const handleToggleSaveJob = async (jobId: string, jobTitle: string) => {
    try {
      const token = authStorage.getAccessToken();
      if (!token) {
        showNotice("Please sign in to save jobs", "error");
        return;
      }

      const res = await apiRequest<any>(`/jobs/${jobId}/save`, {
        method: "POST",
        token,
      });

      if (res.success) {
        if (res.isSaved) {
          showNotice(`Saved "${jobTitle}" to your bookmarks!`);
        } else {
          showNotice(`Removed "${jobTitle}" from bookmarks.`);
        }
        // Refresh saved jobs
        const savedRes = await apiRequest<any>("/jobs/saved/my", { token });
        if (savedRes.success) setSavedJobs(savedRes.data);
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to update saved job", "error");
    }
  };

  // Check if job is saved
  const isJobSaved = (jobId: string) => {
    return savedJobs.some((s) => s.jobId === jobId || s.job?.id === jobId);
  };

  // Check if job is already applied
  const isJobApplied = (jobId: string) => {
    return applications.some((app) => app.jobId === jobId || app.job?.id === jobId);
  };

  // Save Candidate Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const token = authStorage.getAccessToken();
      const payloadSkills = JSON.stringify({
        skills: profileForm.skills,
        education: profileForm.education,
        experience: profileForm.experience,
      });

      const res = await apiRequest<any>("/candidates/me", {
        method: "PATCH",
        body: {
          name: profileForm.name,
          phone: profileForm.phone,
          bio: profileForm.bio,
          skills: payloadSkills,
        },
        token,
      });

      if (res.success) {
        showNotice("Profile updated successfully!");
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to update profile", "error");
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Resume upload / delete / view (real backend + Cloudinary)
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const problem = validateCvFile(file);
    if (problem) {
      showNotice(problem, "error");
      return;
    }

    setIsUploadingResume(true);
    try {
      const form = new FormData();
      form.append("cv", file);
      const res = await apiRequest<any>("/candidates/me/resume", { method: "POST", body: form });
      setResumeData({
        fileName: res.data?.resumeName || file.name,
        uploadedAt: res.data?.resumeUpdatedAt || new Date().toISOString(),
      });
      showNotice(`CV "${file.name}" (${formatFileSize(file.size)}) uploaded successfully!`);
    } catch (err: any) {
      showNotice(err.message || "Could not upload the CV", "error");
    } finally {
      setIsUploadingResume(false);
    }
  };

  const handleDeleteResume = async () => {
    try {
      await apiRequest<any>("/candidates/me/resume", { method: "DELETE" });
      setResumeData(null);
      showNotice("CV removed.");
    } catch (err: any) {
      showNotice(err.message || "Could not remove the CV", "error");
    }
  };

  const handleViewCv = async (path: string) => {
    try {
      await openCv(path);
    } catch (err: any) {
      showNotice(err.message || "Could not open the CV", "error");
    }
  };

  // Filter Jobs based on Search & Filters
  const filteredJobs = jobs.filter((job) => {
    const matchesKeyword =
      !searchKeyword ||
      job.title?.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      job.description?.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      job.company?.name?.toLowerCase().includes(searchKeyword.toLowerCase());

    const matchesLocation =
      !filterLocation ||
      job.location?.toLowerCase().includes(filterLocation.toLowerCase());

    const matchesRole =
      !filterRole ||
      job.title?.toLowerCase().includes(filterRole.toLowerCase());

    return matchesKeyword && matchesLocation && matchesRole;
  });

  // Recommended Jobs based on user skills
  const recommendedJobs = jobs.filter((job) => {
    if (!profileForm.skills) return true;
    const userSkillsArr = profileForm.skills.toLowerCase().split(/[ ,]+/);
    const jobText = `${job.title} ${job.description}`.toLowerCase();
    return userSkillsArr.some((skill) => skill.length > 2 && jobText.includes(skill));
  }).slice(0, 4);

  // Metrics
  const totalJobsCount = jobs.length;
  const totalAppliedCount = applications.length;
  const shortlistedCount = applications.filter((a) => a.status === "SHORTLISTED").length;
  const acceptedCount = applications.filter((a) => a.status === "ACCEPTED").length;
  const scheduledInterviews = applications
    .filter((a) => a.status === "SHORTLISTED" || a.status === "ACCEPTED")
    .map((app) => ({
      id: app.id,
      jobTitle: app.job?.title || "Role",
      companyName: app.job?.company?.name || "Company",
      date: app.status === "ACCEPTED" ? "Accepted - check your email for next steps" : "Shortlisted - the employer may contact you",
    }));

  // Real weekly activity: how many applications were submitted in each of the last 4 weeks
  const weeklyActivity = useMemo(() => {
    const dayMs = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const rows = [3, 2, 1, 0].map((weeksAgo) => {
      const end = now - weeksAgo * 7 * dayMs;
      const start = end - 7 * dayMs;
      const count = applications.filter((a) => {
        const t = new Date(a.appliedAt).getTime();
        return t > start && t <= end;
      }).length;
      return { label: weeksAgo === 0 ? "This week" : weeksAgo === 1 ? "Last week" : `${weeksAgo} weeks ago`, apps: count };
    });
    const max = Math.max(1, ...rows.map((r) => r.apps));
    return rows.map((r) => ({ ...r, percent: Math.round((r.apps / max) * 100) }));
  }, [applications]);

  // Application Status badge
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "SHORTLISTED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 size={13} /> Shortlisted
          </span>
        );
      case "ACCEPTED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/30">
            <CheckCircle2 size={13} /> Accepted
          </span>
        );
      case "REVIEWED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            <Eye size={13} /> Reviewed
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30">
            <XCircle size={13} /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            <Clock size={13} /> Pending Review
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 flex flex-col md:flex-row antialiased transition-colors duration-200">
      {/* Toast Notification Alert */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border text-sm font-semibold transition-all ${
            notification.type === "success"
              ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-emerald-500/40"
              : "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border-rose-500/40"
          }`}
        >
          {notification.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Mobile Top Header */}
      <div className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#172554] text-white flex items-center justify-center font-bold text-xs">
            JPS
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Candidate Portal</h2>
            <p className="text-[10px] text-slate-500">{profileForm.name || userName}</p>
          </div>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* SIDEBAR NAVIGATION */}
      <aside
        className={`w-full md:w-64 bg-white dark:bg-[#111827] border-b md:border-b-0 md:border-r border-slate-200/90 dark:border-slate-800 flex flex-col shrink-0 justify-between ${
          isMobileMenuOpen ? "block" : "hidden md:flex"
        }`}
      >
        <div>
          {/* Logo / Header */}
          <div className="p-6 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#172554] dark:bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
                JPS
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Candidate Portal</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Career Hub</p>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <button
              onClick={() => {
                setActiveTab("home");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "home"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Home size={18} />
              <span>Overview</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("jobs");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "jobs"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Briefcase size={18} />
              <span>Browse Jobs</span>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                activeTab === "jobs" ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {totalJobsCount}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab("applications");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "applications"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <FileCheck2 size={18} />
              <span>My Applications</span>
              {totalAppliedCount > 0 && (
                <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                  activeTab === "applications" ? "bg-white/20 text-white" : "bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                }`}>
                  {totalAppliedCount}
                </span>
              )}
            </button>

            {/* Saved Jobs Tab (Requirement 1 & 4) */}
            <button
              onClick={() => {
                setActiveTab("saved");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "saved"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Bookmark size={18} />
              <span>Saved Jobs</span>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                activeTab === "saved" ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {savedJobs.length}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab("resume");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "resume"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <FileText size={18} />
              <span>My Resume</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("profile");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "profile"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <User size={18} />
              <span>Profile</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer - Logout Button */}
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 overflow-y-auto min-h-screen">
        {/* Top Header Bar */}
        <header className="sticky top-16 z-30 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Search jobs by title, skills, or company..."
                className="w-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab("profile")}
              className="flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              title="View Profile"
            >
              <div className="w-8 h-8 rounded-lg bg-[#172554] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {(profileForm.name || userName).slice(0, 2).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-200">
                {profileForm.name || userName}
              </span>
            </button>
          </div>
        </header>

        {/* Tab 1: HOME (Dashboard Summary, Statistics, Recommended Jobs, Recent Applications) */}
        {activeTab === "home" && (
          <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
            {/* Welcome banner */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Welcome back, {profileForm.name || userName} 👋
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Track your job search progress, interview invites, and tailored opportunities.
                </p>
              </div>
              <button
                onClick={() => setActiveTab("jobs")}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#172554] dark:bg-blue-600 hover:opacity-95 text-white rounded-xl text-sm font-semibold shadow-sm transition w-fit cursor-pointer"
              >
                <Briefcase size={16} />
                <span>Explore Openings</span>
              </button>
            </div>

            {/* Application Statistics (Requirement 4) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Applied Jobs
                  </span>
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    <FileCheck2 size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {totalAppliedCount}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Submitted applications</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Saved Jobs
                  </span>
                  <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                    <Bookmark size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {savedJobs.length}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Bookmarked opportunities</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Accepted
                  </span>
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <Eye size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {acceptedCount}
                </div>
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">Applications accepted</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Shortlisted
                  </span>
                  <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                    <Calendar size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {shortlistedCount}
                </div>
                <p className="text-[11px] text-indigo-600 font-semibold mt-1">Active next rounds</p>
              </div>
            </div>

            {/* Recommended Jobs (Requirement 4) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles size={18} className="text-blue-600 dark:text-blue-400" />
                    Recommended For You
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Matched based on your profile skills and recent job market trends
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("jobs")}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  View All Openings ({jobs.length})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recommendedJobs.map((job) => {
                  const applied = isJobApplied(job.id);
                  const saved = isJobSaved(job.id);
                  return (
                    <div
                      key={job.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:border-blue-400/60 dark:hover:border-blue-500/40 transition card-hover-effect flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="text-base font-bold text-slate-900 dark:text-white hover:text-blue-600 transition">
                              {job.title}
                            </h4>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                              <Building2 size={13} /> {job.company?.name || "Company"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleSaveJob(job.id, job.title)}
                            className={`p-2 rounded-xl border transition cursor-pointer ${
                              saved
                                ? "bg-purple-50 border-purple-200 text-purple-600 dark:bg-purple-950/40 dark:border-purple-800 dark:text-purple-300"
                                : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600 dark:bg-slate-800 dark:border-slate-700"
                            }`}
                            title={saved ? "Saved" : "Save job"}
                          >
                            {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                          {job.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} /> {job.location}
                            </span>
                          )}
                          {job.salary && <span className="font-semibold text-slate-700 dark:text-slate-300">{job.salary}</span>}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {job.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => setSelectedJobDetail(job)}
                          className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          View Details
                        </button>
                        <button
                          disabled={applied}
                          onClick={() => handleApply(job.id, job.title)}
                          className={`px-4 py-1.5 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                            applied
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-[#172554] dark:bg-blue-600 text-white hover:opacity-90"
                          }`}
                        >
                          {applied ? "Applied" : "Apply Now"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Activity Chart & Scheduled Interviews */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <TrendingUp size={18} className="text-blue-600 dark:text-blue-400" />
                      Application Activity Trend
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Applications you submitted each week
                    </p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                    Past 4 Weeks
                  </span>
                </div>

                <div className="space-y-4 pt-1">
                  {weeklyActivity.map((row, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-300 font-semibold">{row.label}</span>
                        <span className="text-slate-500 font-mono">
                          {row.apps} {row.apps === 1 ? "Application" : "Applications"}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden flex">
                        <div
                          className="bg-[#172554] dark:bg-blue-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${row.percent}%`, minWidth: row.apps > 0 ? "6%" : "0" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scheduled Interviews */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Calendar size={18} className="text-purple-600 dark:text-purple-400" />
                      Shortlisted &amp; Accepted
                    </h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 font-mono font-bold">
                      {scheduledInterviews.length}
                    </span>
                  </div>

                  {scheduledInterviews.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Nothing here yet. Applications that employers shortlist or accept will appear here.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {scheduledInterviews.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/50 dark:bg-purple-950/20 space-y-1"
                        >
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{item.jobTitle}</h4>
                          <p className="text-xs text-slate-500">{item.companyName}</p>
                          <span className="inline-block text-[11px] font-semibold text-purple-600 dark:text-purple-400 mt-1">
                            {item.date}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                  You are notified in the app and by email whenever an application status changes.
                </div>
              </div>
            </div>

            {/* Recent Applications Section (Requirement 4) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileCheck2 size={18} className="text-emerald-600 dark:text-emerald-400" />
                  Recent Applications
                </h3>
                <button
                  onClick={() => setActiveTab("applications")}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  View All ({applications.length})
                </button>
              </div>

              {applications.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  You haven't submitted any applications yet. Explore openings to get started!
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {applications.slice(0, 5).map((app) => (
                    <div
                      key={app.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {app.job?.title || "Role"}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {app.job?.company?.name || "Company"} • Applied on{" "}
                          {new Date(app.appliedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div>{renderStatusBadge(app.status)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: JOBS (Browse, Search, Filter, Save, Apply) */}
        {activeTab === "jobs" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Explore Job Opportunities
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Browse open job listings from top companies, save your favorites, and submit applications
              </p>
            </div>

            {/* Filters Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kathmandu, Remote..."
                  value={filterLocation}
                  onChange={(e) => setFilterLocation(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Role / Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Frontend, Engineer..."
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setFilterLocation("");
                    setFilterRole("");
                    setSearchKeyword("");
                  }}
                  className="w-full py-2 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Jobs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {loading ? (
                <div className="col-span-2 p-12 text-center text-sm text-slate-500">Loading open jobs...</div>
              ) : filteredJobs.length === 0 ? (
                <div className="col-span-2 p-12 text-center text-xs text-slate-500">
                  No open jobs match your search criteria.
                </div>
              ) : (
                filteredJobs.map((job) => {
                  const applied = isJobApplied(job.id);
                  const saved = isJobSaved(job.id);
                  return (
                    <div
                      key={job.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:border-blue-400/60 transition card-hover-effect flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="text-base font-bold text-slate-900 dark:text-white">{job.title}</h4>
                            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <Building2 size={13} /> {job.company?.name || "Company"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleSaveJob(job.id, job.title)}
                            className={`p-2 rounded-xl border transition cursor-pointer ${
                              saved
                                ? "bg-purple-50 border-purple-200 text-purple-600 dark:bg-purple-950/40 dark:border-purple-800 dark:text-purple-300"
                                : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600 dark:bg-slate-800 dark:border-slate-700"
                            }`}
                            title={saved ? "Saved" : "Save job"}
                          >
                            {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                          {job.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} /> {job.location}
                            </span>
                          )}
                          {job.salary && <span className="font-semibold text-slate-700 dark:text-slate-300">{job.salary}</span>}
                          <span>• {new Date(job.createdAt).toLocaleDateString()}</span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                          {job.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => setSelectedJobDetail(job)}
                          className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          View Details
                        </button>
                        <button
                          disabled={applied}
                          onClick={() => handleApply(job.id, job.title)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                            applied
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-[#172554] dark:bg-blue-600 text-white hover:opacity-90"
                          }`}
                        >
                          {applied ? "Applied" : "Apply Now"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 3: APPLICATIONS (My Submissions & Status Tracking) */}
        {activeTab === "applications" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                My Job Applications
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Track the status of all your submitted applications ({applications.length} total)
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">Loading your applications...</div>
              ) : applications.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">
                  You haven't applied to any jobs yet. Check out the "Browse Jobs" tab!
                </div>
              ) : (
                applications.map((app) => (
                  <div
                    key={app.id}
                    className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          {app.job?.title || "Role"}
                        </h4>
                        <div>{renderStatusBadge(app.status)}</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {app.job?.company?.name || "Company"}
                        </span>
                        {app.job?.location && (
                          <span className="flex items-center gap-1">
                            <MapPin size={12} /> {app.job.location}
                          </span>
                        )}
                        <span>• Submitted on {new Date(app.appliedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => setViewAppDetail(app)}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 rounded-xl transition cursor-pointer self-start md:self-center"
                    >
                      View Details
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 4: SAVED JOBS (Requirement 1 & 4) */}
        {activeTab === "saved" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Saved & Bookmarked Jobs
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Your shortlisted jobs saved for later review and fast application ({savedJobs.length} total)
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedJobs.length === 0 ? (
                <div className="col-span-2 p-12 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl text-center text-xs text-slate-500">
                  You have not saved any jobs yet. Bookmark jobs while browsing to access them here!
                </div>
              ) : (
                savedJobs.map((item) => {
                  const job = item.job;
                  if (!job) return null;
                  const applied = isJobApplied(job.id);
                  return (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4 card-hover-effect"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="text-base font-bold text-slate-900 dark:text-white">{job.title}</h4>
                            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <Building2 size={13} /> {job.company?.name || "Company"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleSaveJob(job.id, job.title)}
                            className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 transition cursor-pointer"
                            title="Remove from saved"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                          {job.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} /> {job.location}
                            </span>
                          )}
                          {job.salary && <span className="font-semibold text-slate-700 dark:text-slate-300">{job.salary}</span>}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {job.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => setSelectedJobDetail(job)}
                          className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          View Details
                        </button>
                        <button
                          disabled={applied}
                          onClick={() => handleApply(job.id, job.title)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                            applied
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-[#172554] dark:bg-blue-600 text-white hover:opacity-90"
                          }`}
                        >
                          {applied ? "Applied" : "Apply Now"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 5: RESUME */}
        {activeTab === "resume" && (
          <div className="p-6 md:p-8 space-y-6 max-w-4xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Resume & Credentials
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Your saved CV is sent automatically with new applications. You can still attach a different file for a
                single application.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
              {resumeData && (
                <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-lg bg-emerald-600 text-white shrink-0">
                      <FileText size={20} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{resumeData.fileName}</h4>
                      <p className="text-xs text-slate-500">
                        {resumeData.uploadedAt
                          ? `Uploaded ${new Date(resumeData.uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                          : "Saved in your profile"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleViewCv("/candidates/me/resume")}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-blue-700 bg-blue-100 hover:bg-blue-200 cursor-pointer"
                    >
                      View
                    </button>
                    <button
                      onClick={handleDeleteResume}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/40 transition cursor-pointer"
                      title="Remove CV"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}

              <label
                className={`border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 rounded-2xl p-10 flex flex-col items-center justify-center gap-3 transition ${
                  isUploadingResume ? "opacity-60 pointer-events-none" : "cursor-pointer"
                }`}
              >
                <UploadCloud size={36} className="text-blue-600 dark:text-blue-400" />
                <div className="text-center">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {isUploadingResume ? "Uploading..." : resumeData ? "Replace your CV" : "Click to upload your CV"}
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">PDF, DOC or DOCX up to 5 MB</p>
                </div>
                <input type="file" accept={CV_ACCEPT} onChange={handleResumeUpload} className="hidden" />
              </label>
            </div>
          </div>
        )}

        {/* Tab 6: PROFILE */}
        {activeTab === "profile" && (
          <div className="p-6 md:p-8 space-y-6 max-w-4xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Profile Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Keep your details updated so recruiters can discover and contact you
              </p>
            </div>

            <form
              onSubmit={handleSaveProfile}
              className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Professional Bio
                </label>
                <textarea
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                  placeholder="Tell recruiters about your background and experience..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Key Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={profileForm.skills}
                  onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                  placeholder="e.g. React, TypeScript, Node.js, SQL, TailwindCSS"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="px-6 py-2.5 bg-[#172554] dark:bg-blue-600 hover:opacity-95 text-white rounded-xl text-sm font-bold shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{isSavingProfile ? "Saving..." : "Save Profile"}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Selected Job Detail Modal */}
      {selectedJobDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedJobDetail.title}</h3>
                <p className="text-xs text-slate-500">{selectedJobDetail.company?.name || "Company"}</p>
              </div>
              <button
                onClick={() => setSelectedJobDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="text-xs text-slate-500 space-y-1">
              {selectedJobDetail.location && <p>📍 Location: {selectedJobDetail.location}</p>}
              {selectedJobDetail.salary && <p>💰 Salary: {selectedJobDetail.salary}</p>}
            </div>

            <div className="max-h-60 overflow-y-auto text-xs text-slate-700 dark:text-slate-300 leading-relaxed border-t border-b border-slate-100 dark:border-slate-800 py-3">
              {selectedJobDetail.description}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleToggleSaveJob(selectedJobDetail.id, selectedJobDetail.title)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                {isJobSaved(selectedJobDetail.id) ? "Bookmarked ✓" : "Save Job"}
              </button>
              <button
                type="button"
                disabled={isJobApplied(selectedJobDetail.id)}
                onClick={() => handleApply(selectedJobDetail.id, selectedJobDetail.title)}
                className={`px-5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                  isJobApplied(selectedJobDetail.id)
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-500/20"
                    : "bg-[#172554] dark:bg-blue-600 text-white hover:opacity-90"
                }`}
              >
                {isJobApplied(selectedJobDetail.id) ? "Already Applied" : "Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Application Detail Modal */}
      {viewAppDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Application Record</h3>
                <p className="text-xs text-slate-500">{viewAppDetail.job?.title}</p>
              </div>
              <button
                onClick={() => setViewAppDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Status:</span>
                <div>{renderStatusBadge(viewAppDetail.status)}</div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Company:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{viewAppDetail.job?.company?.name || "Company"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Date Applied:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{new Date(viewAppDetail.appliedAt).toLocaleString()}</span>
              </div>
              {viewAppDetail.coverLetter && (
                <div className="py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 block mb-1">Cover letter:</span>
                  <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line break-words text-xs">{viewAppDetail.coverLetter}</p>
                </div>
              )}
              {viewAppDetail.hasCv && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-slate-500">Submitted CV:</span>
                  <button
                    onClick={() => handleViewCv(`/applications/${viewAppDetail.id}/cv`)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-blue-700 bg-blue-100 hover:bg-blue-200 cursor-pointer"
                  >
                    {viewAppDetail.resumeName || "View CV"}
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewAppDetail(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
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

export default CandidateDashboard;