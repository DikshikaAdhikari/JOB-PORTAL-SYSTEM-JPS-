import React, { useState, useEffect } from "react";
import {
  Briefcase,
  PlusCircle,
  Users,
  CheckCircle2,
  MapPin,
  Building2,
  LogOut,
  Trash2,
  Edit3,
  TrendingUp,
  AlertCircle,
  Save,
  Menu,
  X,
  PlayCircle,
  PauseCircle,
  FileText,
} from "lucide-react";
import { authStorage, apiRequest } from "../lib/api";
import { openCv } from "../lib/cv";

interface RecruiterDashboardProps {
  userName: string;
  onLogout: () => void;
  onOpenPostJob?: () => void;
}

type TabType = "jobs" | "applicants" | "post-job" | "company";

export const RecruiterDashboard: React.FC<RecruiterDashboardProps> = ({
  userName,
  onLogout,
  onOpenPostJob,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>("jobs");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Recruiter & Data states
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Applicants view states
  const [selectedJobForApplicants, setSelectedJobForApplicants] = useState<any | null>(null);
  const [applicants, setApplicants] = useState<any[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [applicantFilter, setApplicantFilter] = useState<string>("ALL");

  // Post / Edit Job Form state
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobForm, setJobForm] = useState({
    title: "",
    description: "",
    location: "",
    salary: "",
    status: "OPEN",
  });
  const [isSubmittingJob, setIsSubmittingJob] = useState(false);

  // Edit Company & Recruiter Profile state
  const [companyForm, setCompanyForm] = useState({
    name: "",
    position: "",
    phone: "",
  });
  const [isSavingCompany, setIsSavingCompany] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [orgForm, setOrgForm] = useState({ name: "", description: "", location: "", website: "" });

  // Applicant detail window
  const [viewApplicant, setViewApplicant] = useState<any | null>(null);

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Load Recruiter Profile & Company Jobs from Backend
  const loadRecruiterData = async () => {
    try {
      setLoading(true);
      const token = authStorage.getAccessToken();
      if (!token) return;

      const res = await apiRequest<any>("/recruiters/me", { token });
      if (res.success && res.data) {
        const fetchedJobs = res.data.company?.jobs || [];
        setJobs(fetchedJobs);

        setCompanyForm({
          name: res.data.name || userName,
          position: res.data.position || "",
          phone: res.data.phone || "",
        });

        setCompanyId(res.data.company?.id ?? null);
        setOrgForm({
          name: res.data.company?.name || "",
          description: res.data.company?.description || "",
          location: res.data.company?.location || "",
          website: res.data.company?.website || "",
        });

        if (fetchedJobs.length > 0 && !selectedJobForApplicants) {
          setSelectedJobForApplicants(fetchedJobs[0]);
          loadJobApplicants(fetchedJobs[0].id);
        }
      }
    } catch (err: any) {
      console.error("Recruiter load error:", err);
      showNotice(err?.message || "Could not load recruiter dashboard data.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Load applicants for a specific job
  const loadJobApplicants = async (jobId: string) => {
    try {
      setLoadingApplicants(true);
      const token = authStorage.getAccessToken();
      if (!token) return;

      const res = await apiRequest<any>(`/applications/job/${jobId}`, { token });
      if (res.success && res.data) {
        setApplicants(res.data);
      }
    } catch (err: any) {
      console.error("Failed to load applicants", err);
      setApplicants([]);
    } finally {
      setLoadingApplicants(false);
    }
  };

  useEffect(() => {
    loadRecruiterData();
  }, []);

  // Update Application Status (SHORTLISTED, REJECTED, PENDING)
  const handleUpdateStatus = async (appId: string, newStatus: string) => {
    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<any>(`/applications/${appId}/status`, {
        method: "PATCH",
        body: { status: newStatus },
        token,
      });

      if (res.success) {
        showNotice(`Application status updated to ${newStatus}`);
        setApplicants((prev) =>
          prev.map((app) => (app.id === appId ? { ...app, status: newStatus } : app))
        );
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to update status", "error");
    }
  };

  // Create or Update Job Listing
  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.title || !jobForm.description) {
      showNotice("Job title and description are required.", "error");
      return;
    }

    setIsSubmittingJob(true);
    try {
      const token = authStorage.getAccessToken();
      if (editingJobId) {
        const res = await apiRequest<any>(`/jobs/${editingJobId}`, {
          method: "PATCH",
          body: jobForm,
          token,
        });
        if (res.success) {
          showNotice(`Job "${jobForm.title}" updated successfully!`);
          setEditingJobId(null);
        }
      } else {
        const res = await apiRequest<any>("/jobs", {
          method: "POST",
          body: jobForm,
          token,
        });
        if (res.success) {
          showNotice(`New opening "${jobForm.title}" posted successfully!`);
        }
      }

      setJobForm({ title: "", description: "", location: "", salary: "", status: "OPEN" });
      await loadRecruiterData();
      setActiveTab("jobs");
    } catch (err: any) {
      showNotice(err.message || "Failed to save job opening", "error");
    } finally {
      setIsSubmittingJob(false);
    }
  };

  // Start editing existing job
  const handleStartEditJob = (job: any) => {
    setEditingJobId(job.id);
    setJobForm({
      title: job.title || "",
      description: job.description || "",
      location: job.location || "",
      salary: job.salary || "",
      status: job.status || "OPEN",
    });
    setActiveTab("post-job");
  };

  // Delete Job Listing
  const handleDeleteJob = async (jobId: string, jobTitle: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete the job opening "${jobTitle}"?`)) return;

    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<any>(`/jobs/${jobId}`, {
        method: "DELETE",
        token,
      });

      if (res.success) {
        showNotice(`Job "${jobTitle}" deleted.`);
        if (selectedJobForApplicants?.id === jobId) {
          setSelectedJobForApplicants(null);
          setApplicants([]);
        }
        await loadRecruiterData();
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to delete job", "error");
    }
  };

  // Toggle Job Status (OPEN <-> CLOSED)
  const handleToggleJobStatus = async (jobId: string, currentStatus: string) => {
    const newStatus = currentStatus === "OPEN" ? "CLOSED" : "OPEN";
    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<any>(`/jobs/${jobId}/status`, {
        method: "PATCH",
        body: { status: newStatus },
        token,
      });

      if (res.success) {
        showNotice(`Job status changed to ${newStatus}`);
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: newStatus } : j))
        );
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to change job status", "error");
    }
  };

  // Save Recruiter Profile Details
  const handleSaveRecruiterProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCompany(true);
    try {
      const token = authStorage.getAccessToken();
      const res = await apiRequest<any>("/recruiters/me", {
        method: "PATCH",
        body: companyForm,
        token,
      });

      if (res.success && companyId) {
        await apiRequest<any>(`/companies/${companyId}`, {
          method: "PATCH",
          body: orgForm,
          token,
        });
      }

      if (res.success) {
        showNotice("Profile and company details updated successfully!");
      }
    } catch (err: any) {
      showNotice(err.message || "Failed to update profile", "error");
    } finally {
      setIsSavingCompany(false);
    }
  };

  const handleViewCv = async (appId: string) => {
    try {
      await openCv(`/applications/${appId}/cv`);
    } catch (err: any) {
      showNotice(err.message || "Could not open the CV", "error");
    }
  };

  const STATUS_OPTIONS = ["PENDING", "REVIEWED", "SHORTLISTED", "ACCEPTED", "REJECTED"];
  const statusBadgeClass = (status: string) =>
    status === "ACCEPTED"
      ? "bg-green-50 text-green-700 border border-green-300"
      : status === "SHORTLISTED"
      ? "bg-emerald-50 text-emerald-600 border border-emerald-300"
      : status === "REVIEWED"
      ? "bg-blue-50 text-blue-600 border border-blue-300"
      : status === "REJECTED"
      ? "bg-rose-50 text-rose-600 border border-rose-300"
      : "bg-amber-50 text-amber-600 border border-amber-300";

  const activeJobsCount = jobs.filter((j) => j.status === "OPEN").length;
  const filteredApplicants = applicants.filter((a) => {
    if (applicantFilter === "ALL") return true;
    return a.status === applicantFilter;
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 flex flex-col md:flex-row antialiased transition-colors duration-200">
      {/* Toast Notification */}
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
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Employer Portal</h2>
            <p className="text-[10px] text-slate-500">{companyForm.name || userName}</p>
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
          {/* Header */}
          <div className="p-6 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#172554] dark:bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
                JPS
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Recruiter Hub</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Employer Management</p>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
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
              <span>Posted Jobs</span>
              <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                activeTab === "jobs" ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {jobs.length}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab("applicants");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "applicants"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Users size={18} />
              <span>Applicants</span>
              {applicants.length > 0 && (
                <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                  activeTab === "applicants" ? "bg-white/20 text-white" : "bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                }`}>
                  {applicants.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setEditingJobId(null);
                setJobForm({ title: "", description: "", location: "", salary: "", status: "OPEN" });
                setActiveTab("post-job");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "post-job"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <PlusCircle size={18} />
              <span>Post New Opening</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("company");
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-left cursor-pointer ${
                activeTab === "company"
                  ? "bg-[#172554] text-white shadow-sm dark:bg-blue-600"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
              }`}
            >
              <Building2 size={18} />
              <span>Company Profile</span>
            </button>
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
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Employer:</span>
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {companyForm.name || userName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (onOpenPostJob) {
                  onOpenPostJob();
                } else {
                  setEditingJobId(null);
                  setJobForm({ title: "", description: "", location: "", salary: "", status: "OPEN" });
                  setActiveTab("post-job");
                }
              }}
              className="px-4 py-2 bg-[#172554] dark:bg-blue-600 hover:opacity-95 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle size={15} />
              <span>Create Listing</span>
            </button>
          </div>
        </header>

        {/* TAB 1: POSTED JOBS (Requirement 1 & 4) */}
        {activeTab === "jobs" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Posted Job Listings
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage your active openings, update position specs, review candidate applications, or close roles
                </p>
              </div>
            </div>

            {/* Recruiter Hiring Statistics (Requirement 4) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <span>Total Posted Jobs</span>
                  <Briefcase size={16} className="text-blue-600" />
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {jobs.length}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Total listings created</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  <span>Active Listings</span>
                  <CheckCircle2 size={16} />
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {activeJobsCount}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Accepting applications</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                  <span>Hiring Velocity</span>
                  <TrendingUp size={16} />
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 font-mono">
                  {jobs.length > 0 ? "Fast" : "Idle"}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Active candidate interest</p>
              </div>
            </div>

            {/* Job Listings List */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">Loading your job listings...</div>
              ) : jobs.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500 space-y-3">
                  <p>You haven't posted any job openings yet.</p>
                  <button
                    onClick={() => setActiveTab("post-job")}
                    className="px-4 py-2 bg-[#172554] dark:bg-blue-600 text-white rounded-xl text-xs font-bold"
                  >
                    Post Your First Job
                  </button>
                </div>
              ) : (
                jobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{job.title}</h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            job.status === "OPEN"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {job.location && (
                          <span className="flex items-center gap-1">
                            <MapPin size={12} /> {job.location}
                          </span>
                        )}
                        {job.salary && <span className="font-semibold text-slate-700 dark:text-slate-300">{job.salary}</span>}
                        <span>• Posted {new Date(job.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      <button
                        onClick={() => {
                          setSelectedJobForApplicants(job);
                          loadJobApplicants(job.id);
                          setActiveTab("applicants");
                        }}
                        className="px-3.5 py-1.5 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Users size={14} />
                        <span>Applicants</span>
                      </button>

                      <button
                        onClick={() => handleToggleJobStatus(job.id, job.status)}
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        {job.status === "OPEN" ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
                        <span>{job.status === "OPEN" ? "Close" : "Open"}</span>
                      </button>

                      <button
                        onClick={() => handleStartEditJob(job)}
                        className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                        title="Edit Job"
                      >
                        <Edit3 size={15} />
                      </button>

                      <button
                        onClick={() => handleDeleteJob(job.id, job.title)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900 transition cursor-pointer"
                        title="Delete Job"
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

        {/* TAB 2: APPLICANTS */}
        {activeTab === "applicants" && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Candidate Applications
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Review applicant profiles, evaluate qualifications, and update candidate hiring stages
                </p>
              </div>

              {/* Status filter */}
              <div className="flex items-center gap-2 text-xs">
                {["ALL", ...STATUS_OPTIONS].map((st) => (
                  <button
                    key={st}
                    onClick={() => setApplicantFilter(st)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      applicantFilter === st
                        ? "bg-[#172554] dark:bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Select Job Picker if multiple jobs exist */}
            {jobs.length > 1 && (
              <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                <span className="font-semibold text-slate-500">Filter by Opening:</span>
                <select
                  value={selectedJobForApplicants?.id || ""}
                  onChange={(e) => {
                    const found = jobs.find((j) => j.id === e.target.value);
                    if (found) {
                      setSelectedJobForApplicants(found);
                      loadJobApplicants(found.id);
                    }
                  }}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 font-bold text-slate-900 dark:text-white outline-none"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Applicants List */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {loadingApplicants ? (
                <div className="p-12 text-center text-sm text-slate-500">Loading applicants...</div>
              ) : filteredApplicants.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">
                  No applicants found for this status.
                </div>
              ) : (
                filteredApplicants.map((app) => (
                  <div
                    key={app.id}
                    className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          {app.candidate?.name || "Applicant"}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass(app.status)}`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {app.candidate?.user?.email && <span>📧 {app.candidate.user.email}</span>}
                        {app.candidate?.phone && <span>📞 {app.candidate.phone}</span>}
                        <span>• Applied {new Date(app.appliedAt).toLocaleDateString()}</span>
                      </div>
                      {app.candidate?.skills && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                          <span className="font-semibold text-slate-500">Skills: </span>
                          {app.candidate.skills}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end md:self-center">
                      <button
                        onClick={() => setViewApplicant(app)}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        <FileText size={14} />
                        <span>Profile &amp; CV</span>
                      </button>

                      <select
                        value={app.status}
                        onChange={(e) => handleUpdateStatus(app.id, e.target.value)}
                        aria-label="Application status"
                        className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold outline-none cursor-pointer border border-slate-200 dark:border-slate-700"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st.charAt(0) + st.slice(1).toLowerCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: POST / EDIT JOB FORM (Requirement 1) */}
        {activeTab === "post-job" && (
          <div className="p-6 md:p-8 space-y-6 max-w-4xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {editingJobId ? "Edit Job Listing" : "Post a New Opening"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Fill in the job details to publish this opening across the candidate network
              </p>
            </div>

            <form
              onSubmit={handleSaveJob}
              className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Job Title *
                </label>
                <input
                  type="text"
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  placeholder="e.g. Senior Frontend Engineer"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    placeholder="e.g. Kathmandu, Remote"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Salary Range
                  </label>
                  <input
                    type="text"
                    value={jobForm.salary}
                    onChange={(e) => setJobForm({ ...jobForm, salary: e.target.value })}
                    placeholder="e.g. $70k - $90k"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Publication Status
                  </label>
                  <select
                    value={jobForm.status}
                    onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                  >
                    <option value="OPEN">Open (Live for applicants)</option>
                    <option value="DRAFT">Draft</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Job Description & Qualifications *
                </label>
                <textarea
                  rows={6}
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  placeholder="Outline responsibilities, required skills, and perks..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none leading-relaxed"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingJobId(null);
                    setActiveTab("jobs");
                  }}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingJob}
                  className="px-6 py-2.5 bg-[#172554] dark:bg-blue-600 hover:opacity-95 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{isSubmittingJob ? "Saving..." : editingJobId ? "Update Job" : "Publish Listing"}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: COMPANY PROFILE */}
        {activeTab === "company" && (
          <div className="p-6 md:p-8 space-y-6 max-w-4xl mx-auto">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Organization & Recruiter Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Maintain your employer brand so candidates can learn about your culture and mission
              </p>
            </div>

            <form
              onSubmit={handleSaveRecruiterProfile}
              className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Recruiter Name
                  </label>
                  <input
                    type="text"
                    value={companyForm.name}
                    onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Position / Title
                  </label>
                  <input
                    type="text"
                    value={companyForm.position}
                    onChange={(e) => setCompanyForm({ ...companyForm, position: e.target.value })}
                    placeholder="e.g. Lead Technical Recruiter"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={companyForm.phone}
                  onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                  placeholder="e.g. +977 9800000000"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                />
              </div>

              {companyId && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Company details</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Company name</label>
                      <input
                        type="text"
                        value={orgForm.name}
                        maxLength={150}
                        onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Location</label>
                      <input
                        type="text"
                        value={orgForm.location}
                        maxLength={200}
                        onChange={(e) => setOrgForm({ ...orgForm, location: e.target.value })}
                        placeholder="e.g. Kathmandu, Nepal"
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Website</label>
                    <input
                      type="url"
                      value={orgForm.website}
                      maxLength={300}
                      onChange={(e) => setOrgForm({ ...orgForm, website: e.target.value })}
                      placeholder="https://example.com"
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">About the company</label>
                    <textarea
                      rows={4}
                      value={orgForm.description}
                      maxLength={3000}
                      onChange={(e) => setOrgForm({ ...orgForm, description: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none resize-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSavingCompany}
                  className="px-6 py-2.5 bg-[#172554] dark:bg-blue-600 hover:opacity-95 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{isSavingCompany ? "Saving..." : "Save Profile"}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {viewApplicant && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewApplicant(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 my-8 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                  {viewApplicant.candidate?.name || "Applicant"}
                </h3>
                <p className="text-xs text-slate-500">
                  Applied {new Date(viewApplicant.appliedAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setViewApplicant(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <dl className="text-sm space-y-2">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900 dark:text-white break-all text-right">
                  {viewApplicant.candidate?.user?.email || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">{viewApplicant.candidate?.phone || "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass(viewApplicant.status)}`}>
                    {viewApplicant.status}
                  </span>
                </dd>
              </div>
            </dl>

            {viewApplicant.candidate?.bio && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">About</h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line break-words">
                  {viewApplicant.candidate.bio}
                </p>
              </div>
            )}
            {viewApplicant.candidate?.skills && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Skills</h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 break-words">{viewApplicant.candidate.skills}</p>
              </div>
            )}
            {viewApplicant.coverLetter && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Cover letter</h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line break-words">
                  {viewApplicant.coverLetter}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              {viewApplicant.hasCv ? (
                <button
                  onClick={() => handleViewCv(viewApplicant.id)}
                  className="px-4 py-2 bg-[#172554] dark:bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <FileText size={14} />
                  <span>View / download CV{viewApplicant.resumeName ? ` (${viewApplicant.resumeName})` : ""}</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400">No CV attached</span>
              )}

              <select
                value={viewApplicant.status}
                onChange={async (e) => {
                  const next = e.target.value;
                  await handleUpdateStatus(viewApplicant.id, next);
                  setViewApplicant((prev: any) => (prev ? { ...prev, status: next } : prev));
                }}
                aria-label="Application status"
                className="px-2.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold outline-none cursor-pointer border border-slate-200 dark:border-slate-700"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st.charAt(0) + st.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterDashboard;