import React, { useState, useEffect } from "react";
import {
  Users,
  Briefcase,
  FileCheck2,
  Building2,
  Mail,
  CheckCircle2,
  Clock,
  XCircle,
  LogOut,
  Trash2,
  Search,
  ShieldCheck,
  MapPin,
  TrendingUp,
  Palette,
  AlertTriangle,
  PauseCircle,
  PlayCircle,
  Menu,
  X,
  FileText,
} from "lucide-react";
import { authStorage, apiRequest } from "../lib/api";
import type { JobStatus, UserStatus } from "../lib/api";
import { openCv } from "../lib/cv";
import AdminAppearanceSettings from "../components/AdminAppearanceSettings";

interface AdminDashboardProps {
  userName: string;
  onLogout: () => void;
}

type AdminTab = "overview" | "jobs" | "candidates" | "recruiters" | "applications" | "appearance";

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  userName,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Data states
  const [candidates, setCandidates] = useState<any[]>([]);
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [jobStatusFilter, setJobStatusFilter] = useState<string>("ALL");

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadAllAdminData = async () => {
    try {
      setLoading(true);
      const token = authStorage.getAccessToken();
      if (!token) return;

      const [candRes, recRes, jobRes, appRes] = await Promise.all([
        apiRequest<any>("/candidates", { token }),
        apiRequest<any>("/recruiters", { token }),
        apiRequest<any>("/jobs/admin/all", { token }),
        apiRequest<any>("/applications/all", { token }),
      ]);

      if (candRes.success && candRes.data) setCandidates(candRes.data);
      if (recRes.success && recRes.data) setRecruiters(recRes.data);
      if (jobRes.success && jobRes.data) setJobs(jobRes.data);
      if (appRes.success && appRes.data) setApplications(appRes.data);
    } catch (err: any) {
      console.error("Failed to load admin data:", err);
      showNotice(err?.message || "Failed to load admin dashboard data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  // Admin delete job
  const handleDeleteJob = async (jobId: string, jobTitle: string) => {
    if (!window.confirm(`Admin confirmation: Permanently delete job listing "${jobTitle}"? This cannot be undone.`)) return;

    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<any>(`/jobs/${jobId}`, {
        method: "DELETE",
        token,
      });

      if (res.success) {
        showNotice(`Job "${jobTitle}" was permanently deleted.`);
        setJobs((prev) => prev.filter((j) => j.id !== jobId));
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to delete job", "error");
    }
  };

  // Admin change job status (OPEN, SUSPENDED, PENDING, CLOSED, DRAFT)
  const handleChangeJobStatus = async (jobId: string, newStatus: JobStatus) => {
    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<any>(`/jobs/${jobId}/status`, {
        method: "PATCH",
        body: { status: newStatus },
        token,
      });

      if (res.success) {
        showNotice(`Job status updated to ${newStatus}`);
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: newStatus } : j))
        );
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to update job status", "error");
    }
  };

  // Admin change user account status (ACTIVE, INACTIVE, BANNED)
  const handleChangeUserStatus = async (userId: string, newStatus: UserStatus, displayName: string) => {
    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<any>(`/admin/users/${userId}/status`, {
        method: "PATCH",
        body: { status: newStatus },
        token,
      });

      if (res.success) {
        showNotice(`${displayName}'s account status updated to ${newStatus}`);
        setCandidates((prev) =>
          prev.map((c) => (c.user?.id === userId ? { ...c, user: { ...c.user, status: newStatus } } : c))
        );
        setRecruiters((prev) =>
          prev.map((r) => (r.user?.id === userId ? { ...r, user: { ...r.user, status: newStatus } } : r))
        );
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to update user status", "error");
    }
  };

  const renderUserStatusBadge = (status?: string) => {
    switch (status) {
      case "BANNED":
        return (
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-semibold">
            Banned
          </span>
        );
      case "INACTIVE":
        return (
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-semibold">
            Inactive
          </span>
        );
      default:
        return (
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-semibold">
            Active
          </span>
        );
    }
  };

  // Status Badge Helper for Applications
  const renderAppStatusBadge = (status: string) => {
    switch (status) {
      case "SHORTLISTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 size={12} /> Shortlisted
          </span>
        );
      case "ACCEPTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/30">
            <CheckCircle2 size={12} /> Accepted
          </span>
        );
      case "REVIEWED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            <CheckCircle2 size={12} /> Reviewed
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30">
            <XCircle size={12} /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            <Clock size={12} /> Pending
          </span>
        );
    }
  };

  // Status Badge Helper for Jobs
  const renderJobStatusBadge = (status: string) => {
    switch (status) {
      case "OPEN":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 uppercase">
            <CheckCircle2 size={11} /> Open
          </span>
        );
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 uppercase">
            <Clock size={11} /> Pending Review
          </span>
        );
      case "SUSPENDED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 uppercase">
            <AlertTriangle size={11} /> Suspended
          </span>
        );
      case "CLOSED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/30 uppercase">
            Closed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-500/10 text-slate-500 border border-slate-500/30 uppercase">
            {status}
          </span>
        );
    }
  };

  // Stat counts
  const openJobsCount = jobs.filter((j) => j.status === "OPEN").length;
  const pendingJobsCount = jobs.filter((j) => j.status === "PENDING").length;
  const suspendedJobsCount = jobs.filter((j) => j.status === "SUSPENDED").length;
  const closedJobsCount = jobs.filter((j) => j.status === "CLOSED").length;

  // Filtered Lists
  const filteredCandidates = candidates.filter(
    (c) =>
      c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredRecruiters = recruiters.filter(
    (r) =>
      r.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.company?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredJobs = jobs.filter((j) => {
    const matchesSearch =
      j.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.company?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.location?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = jobStatusFilter === "ALL" || j.status === jobStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredApplications = applications.filter(
    (a) =>
      a.job?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.candidate?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.job?.company?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 flex flex-col md:flex-row antialiased transition-colors duration-200">
      {/* Toast Notice */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border text-sm font-semibold transition-all ${
            notification.type === "success"
              ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-emerald-500/40"
              : "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border-rose-500/40"
          }`}
        >
          {notification.type === "success" ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Mobile Header Bar */}
      <div className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#172554] text-white flex items-center justify-center font-bold text-xs">
            JPS
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Admin Hub</h2>
            <p className="text-[10px] text-slate-500">Super Administrator</p>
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
          {/* Logo Header */}
          <div className="p-6 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#172554] dark:bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
                JPS
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Admin Console</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Platform Command Center</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Admin
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <button
              onClick={() => {
                setActiveTab("overview");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "overview"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <TrendingUp size={18} />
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
              <span>Job Listings</span>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                activeTab === "jobs" ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {jobs.length}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab("candidates");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "candidates"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Users size={18} />
              <span>Candidates</span>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                activeTab === "candidates" ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {candidates.length}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab("recruiters");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "recruiters"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Building2 size={18} />
              <span>Employers / Recruiters</span>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                activeTab === "recruiters" ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {recruiters.length}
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
              <span>All Applications</span>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                activeTab === "applications" ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {applications.length}
              </span>
            </button>

            {/* NEW: Appearance & Customization Section */}
            <div className="pt-2 my-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => {
                  setActiveTab("appearance");
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                  activeTab === "appearance"
                    ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                    : "text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                }`}
              >
                <Palette size={18} />
                <span>Appearance & Theme</span>
                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 uppercase">
                  New
                </span>
              </button>
            </div>
          </nav>
        </div>

        {/* Sidebar Footer */}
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
        {/* Top Header */}
        <header className="sticky top-16 z-30 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search candidates, companies, jobs, applications..."
                className="w-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <ShieldCheck size={16} className="text-blue-600 dark:text-blue-400" />
            <span className="hidden sm:inline">Signed in as</span>
            <span className="font-bold text-slate-900 dark:text-white">{userName}</span>
          </div>
        </header>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                System Analytics & Activity
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Real-time metrics from the live PostgreSQL database across accounts, job listings, and candidate applications
              </p>
            </div>

            {/* Metrics Row 1: Users & Counts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Candidates
                  </span>
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    <Users size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {candidates.length}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Registered job seekers</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Recruiters
                  </span>
                  <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                    <Building2 size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {recruiters.length}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Hiring organizations</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Job Postings
                  </span>
                  <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                    <Briefcase size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {jobs.length}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">All statuses combined</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Applications
                  </span>
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <FileCheck2 size={18} />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {applications.length}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Total candidate submissions</p>
              </div>
            </div>

            {/* Metrics Row 2: Job Listing Status Breakdown (Requirement 4) */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
                Job Listings Status Overview
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-emerald-500/20 rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                    <span>Active / Open</span>
                    <CheckCircle2 size={15} />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                    {openJobsCount}
                  </div>
                  <span className="text-[10px] text-slate-500">Live for candidates</span>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-amber-500/20 rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-400 font-bold">
                    <span>Pending Moderation</span>
                    <Clock size={15} />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                    {pendingJobsCount}
                  </div>
                  <span className="text-[10px] text-slate-500">Awaiting approval</span>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-rose-500/20 rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-rose-600 dark:text-rose-400 font-bold">
                    <span>Suspended</span>
                    <AlertTriangle size={15} />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                    {suspendedJobsCount}
                  </div>
                  <span className="text-[10px] text-slate-500">Flagged or frozen</span>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                    <span>Closed / Expired</span>
                    <PauseCircle size={15} />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                    {closedJobsCount}
                  </div>
                  <span className="text-[10px] text-slate-500">No longer accepting</span>
                </div>
              </div>
            </div>

            {/* Recent Platform Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Jobs */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Briefcase size={16} className="text-blue-600 dark:text-blue-400" />
                    Latest Job Postings
                  </h3>
                  <button
                    onClick={() => setActiveTab("jobs")}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    View All ({jobs.length})
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {jobs.slice(0, 5).map((j) => (
                    <div key={j.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{j.title}</p>
                        <p className="text-slate-500">{j.company?.name || "Company"} • {j.location || "Remote"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {renderJobStatusBadge(j.status)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Applications */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileCheck2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                    Latest Application Submissions
                  </h3>
                  <button
                    onClick={() => setActiveTab("applications")}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    View All ({applications.length})
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {applications.slice(0, 5).map((a) => (
                    <div key={a.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{a.candidate?.name}</p>
                        <p className="text-slate-500">applied to <span className="font-medium text-slate-700 dark:text-slate-300">{a.job?.title}</span></p>
                      </div>
                      <div>{renderAppStatusBadge(a.status)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MANAGE JOB POSTINGS (Requirement 1 & 4) */}
        {activeTab === "jobs" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  All Platform Job Postings
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Oversee all listings, approve pending jobs, suspend listings, or adjust publication status
                </p>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800 rounded-xl overflow-x-auto text-xs">
                {["ALL", "OPEN", "PENDING", "DRAFT", "SUSPENDED", "CLOSED"].map((status) => (
                  <button
                    key={status}
                    onClick={() => setJobStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer whitespace-nowrap ${
                      jobStatusFilter === status
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">Loading job postings from database...</div>
              ) : filteredJobs.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">
                  No jobs found matching filter "{jobStatusFilter}".
                </div>
              ) : (
                filteredJobs.map((j) => (
                  <div
                    key={j.id}
                    className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">{j.title}</h4>
                        {renderJobStatusBadge(j.status)}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1">
                          <Building2 size={13} /> {j.company?.name || "Company"}
                        </span>
                        {j.location && (
                          <span className="flex items-center gap-1">
                            <MapPin size={12} /> {j.location}
                          </span>
                        )}
                        {j.salary && <span>• {j.salary}</span>}
                        <span>• Posted {new Date(j.createdAt).toLocaleDateString()}</span>
                        <span>• {j._count?.applications || 0} applicants</span>
                      </div>
                    </div>

                    {/* Action Controls for Admin */}
                    <div className="flex items-center gap-2 self-end md:self-center flex-wrap">
                      {j.status !== "OPEN" && (
                        <button
                          onClick={() => handleChangeJobStatus(j.id, "OPEN")}
                          className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          <PlayCircle size={14} />
                          Approve / Open
                        </button>
                      )}

                      {j.status !== "SUSPENDED" && (
                        <button
                          onClick={() => handleChangeJobStatus(j.id, "SUSPENDED")}
                          className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 hover:bg-rose-100 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          <AlertTriangle size={14} />
                          Suspend
                        </button>
                      )}

                      {j.status === "OPEN" && (
                        <button
                          onClick={() => handleChangeJobStatus(j.id, "CLOSED")}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          <PauseCircle size={14} />
                          Close
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteJob(j.id, j.title)}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 transition cursor-pointer"
                        title="Delete Permanently"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CANDIDATES */}
        {activeTab === "candidates" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Registered Candidates
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Candidate profiles and user accounts ({candidates.length} total)
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">Loading candidates...</div>
              ) : filteredCandidates.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">No candidates match search.</div>
              ) : (
                filteredCandidates.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</h4>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Mail size={12} /> {c.user?.email}
                        </span>
                        {c.phone && <span>📞 {c.phone}</span>}
                        <span>Joined: {new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>
                      {c.skills && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 pt-0.5">
                          <span className="text-slate-400">Skills: </span>
                          {c.skills}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                      {renderUserStatusBadge(c.user?.status)}
                      {c.user?.id && (
                        <>
                          {c.user?.status !== "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() => handleChangeUserStatus(c.user.id, "ACTIVE", c.name)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                            >
                              Activate
                            </button>
                          )}
                          {c.user?.status !== "BANNED" && (
                            <button
                              type="button"
                              onClick={() => handleChangeUserStatus(c.user.id, "BANNED", c.name)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                            >
                              Ban
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: RECRUITERS */}
        {activeTab === "recruiters" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Verified Employers & Recruiters
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Employer organizations and hiring manager records ({recruiters.length} total)
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">Loading recruiters...</div>
              ) : filteredRecruiters.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">No recruiters match search.</div>
              ) : (
                filteredRecruiters.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{r.name}</h4>
                        {r.position && (
                          <span className="text-xs text-slate-500">({r.position})</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                          <Building2 size={13} /> {r.company?.name || "Independent Company"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail size={12} /> {r.user?.email}
                        </span>
                        {r.phone && <span>📞 {r.phone}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                      {renderUserStatusBadge(r.user?.status)}
                      {r.user?.id && (
                        <>
                          {r.user?.status !== "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() => handleChangeUserStatus(r.user.id, "ACTIVE", r.name)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                            >
                              Activate
                            </button>
                          )}
                          {r.user?.status !== "BANNED" && (
                            <button
                              type="button"
                              onClick={() => handleChangeUserStatus(r.user.id, "BANNED", r.name)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                            >
                              Ban
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: ALL APPLICATIONS */}
        {activeTab === "applications" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                All Candidate Applications
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Oversee all submissions across all organizations and job listings ({applications.length} total)
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">Loading applications...</div>
              ) : filteredApplications.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">No applications match criteria.</div>
              ) : (
                filteredApplications.map((app) => (
                  <div
                    key={app.id}
                    className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{app.candidate?.name}</h4>
                        <span className="text-xs text-slate-400">applied for</span>
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">{app.job?.title}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span>Company: {app.job?.company?.name || "Company"}</span>
                        {app.candidate?.user?.email && <span>• {app.candidate.user.email}</span>}
                        {app.candidate?.phone && <span>• {app.candidate.phone}</span>}
                        <span>• Date: {new Date(app.appliedAt).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {app.hasCv && (
                        <button
                          onClick={async () => {
                            try {
                              await openCv(`/applications/${app.id}/cv`);
                            } catch (err: any) {
                              showNotice(err.message || "Could not open CV", "error");
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/40 dark:text-blue-300 dark:hover:bg-blue-900/60 transition cursor-pointer"
                          title="View submitted CV"
                        >
                          <FileText size={14} />
                          <span>View CV</span>
                        </button>
                      )}
                      <div>{renderAppStatusBadge(app.status)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 6: NEW APPEARANCE & CUSTOMIZATION (Requirement 2) */}
        {activeTab === "appearance" && (
          <div className="p-6 md:p-8 max-w-7xl mx-auto">
            <AdminAppearanceSettings />
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;