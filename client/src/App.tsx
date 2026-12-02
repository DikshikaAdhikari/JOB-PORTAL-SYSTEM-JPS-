import { useState, useEffect, useCallback, useRef } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import JobCategories from "./components/JobCategories";
import JobListings from "./components/JobListings";
import TopCompanies from "./components/TopCompanies";
import Footer from "./components/Footer";

// Modals
import JobDetailModal from "./components/JobDetailModal";
import ApplyJobModal from "./components/ApplyJobModal";
import PostJobModal from "./components/PostJobModal";

// Pages
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import FindJobsPage from "./pages/FindJobsPage";
import CandidateDashboard from "./pages/CandidateDashboard";
import RecruiterDashboard from "./pages/RecruiterDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotificationsPage from "./pages/NotificationsPage";

import { CheckCircle2, X } from "lucide-react";

// Auth + data helpers
import { apiRequest, authStorage, SESSION_ENDED_EVENT } from "./lib/api";
import type { SessionEndReason } from "./lib/api";
import { fetchOpenJobs } from "./lib/jobs";
import type { ApiJob } from "./lib/jobs";
import { dashboardViewFor, isViewName, resolveView, viewFromHash, viewFromLocation } from "./lib/route.ts";
import type { ViewName } from "./lib/route.ts";

type UserSession = { role: string; name: string; email: string };

const SESSION_END_MESSAGES: Record<SessionEndReason, string> = {
  expired: "Your session has expired. Please sign in again.",
  banned: "Your account has been banned.",
  inactive: "Your account is inactive.",
};

const readStoredSession = (): UserSession | null => {
  const saved = authStorage.getUser();
  return saved ? { role: saved.role, name: saved.name, email: saved.email } : null;
};

const writeHash = (view: ViewName) => {
  const next = view === "home" ? "" : view;
  if (window.location.hash.replace("#", "") !== next) {
    window.location.hash = next;
  }
};

export default function App() {
  // User session state (restored from storage, so a page refresh keeps the user signed in)
  const [userSession, setUserSession] = useState<UserSession | null>(readStoredSession);
  // The ref always holds the newest session, so handlers never act on a stale value.
  const sessionRef = useRef<UserSession | null>(userSession);
  const applySession = useCallback((next: UserSession | null) => {
    sessionRef.current = next;
    setUserSession(next);
  }, []);

  const [currentView, setCurrentView] = useState<ViewName>(() =>
    resolveView(viewFromLocation(window.location) ?? "home", readStoredSession())
  );

  // Live jobs from the backend
  const [jobs, setJobs] = useState<ApiJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState("");

  const [searchParams, setSearchParams] = useState({ keyword: "", location: "", category: "" });

  // Modals state
  const [selectedJob, setSelectedJob] = useState<ApiJob | null>(null);
  const [applyJob, setApplyJob] = useState<ApiJob | null>(null);
  const [isPostJobOpen, setIsPostJobOpen] = useState(false);
  // Changing this number remounts the recruiter dashboard so it reloads after a job is posted from the navbar.
  const [dashboardKey, setDashboardKey] = useState(0);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError("");
    try {
      setJobs(await fetchOpenJobs());
    } catch (err) {
      setJobsError(err instanceof Error ? err.message : "Could not load job listings.");
    } finally {
      setJobsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  // Sync hash routing (also protects dashboard pages: no session or wrong role -> redirected)
  useEffect(() => {
    const syncFromHash = () => {
      const rawHash = window.location.hash;
      const hashView = viewFromHash(rawHash);
      // Ignore in-page anchor hashes (e.g. #jobs, #companies-section) so they don't overwrite the active view.
      if (rawHash && rawHash !== "#" && !hashView) return;

      const requested = hashView ?? viewFromLocation(window.location) ?? "home";
      const resolved = resolveView(requested, sessionRef.current);
      setCurrentView(resolved);
      if (resolved !== requested) writeHash(resolved);
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  // The API layer fires this when the session can no longer be used (expired, banned, inactive)
  useEffect(() => {
    const handleSessionEnded = (event: Event) => {
      const reason = (event as CustomEvent<{ reason?: SessionEndReason }>).detail?.reason ?? "expired";
      applySession(null);
      setSelectedJob(null);
      setApplyJob(null);
      setIsPostJobOpen(false);
      showToast(SESSION_END_MESSAGES[reason]);
      setCurrentView("login");
      writeHash("login");
    };
    window.addEventListener(SESSION_ENDED_EVENT, handleSessionEnded);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, handleSessionEnded);
  }, [applySession, showToast]);

  const navigateTo = useCallback((view: ViewName) => {
    const resolved = resolveView(view, sessionRef.current);
    setCurrentView(resolved);
    writeHash(resolved);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // What is actually shown: never a dashboard without a matching login, even for a single render.
  const activeView = resolveView(currentView, userSession);

  const handleHeroSearch = (params: { keyword: string; location: string; category: string }) => {
    setSearchParams(params);
    navigateTo("find-jobs");
  };

  const handleSelectCategory = (categoryName: string) => {
    setSearchParams({ keyword: "", location: "", category: categoryName });
    navigateTo("find-jobs");
  };

  const handleSelectCompany = (company: { id: string; name: string }) => {
    setSearchParams({ keyword: company.name, location: "", category: "" });
    navigateTo("find-jobs");
  };

  const handleLoginSuccess = (session: { role: string; name: string; email: string }) => {
    applySession(session);
    showToast(`Welcome back, ${session.name}!`);
    navigateTo(dashboardViewFor(session.role));
  };

  const handleRegisterSuccess = (session: { role: string; name: string; email: string }) => {
    showToast(`Account created for ${session.name}! Please sign in to continue.`);
    navigateTo("login");
  };

  const handleLogout = async () => {
    try {
      // Logout is stateless on the server; the call is best-effort and works even with an expired token.
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // ignore - the local session is cleared below either way
    } finally {
      authStorage.clearSession();
      applySession(null);
      setSelectedJob(null);
      setApplyJob(null);
      setIsPostJobOpen(false);
      showToast("Signed out successfully.");
      navigateTo("home");
    }
  };

  // Apply button anywhere in the app: only signed-in candidates can apply.
  const handleApplyRequest = (job: ApiJob) => {
    const session = sessionRef.current;
    setSelectedJob(null);
    if (!session) {
      showToast("Please sign in as a candidate to apply for jobs.");
      navigateTo("login");
      return;
    }
    if (session.role !== "CANDIDATE") {
      showToast("Only candidate accounts can apply for jobs.");
      return;
    }
    setApplyJob(job);
  };

  const handleApplySuccess = (jobTitle: string) => {
    showToast(`Application for "${jobTitle}" submitted!`);
    setDashboardKey((k) => k + 1); // reloads the candidate dashboard so the new application shows up
    loadJobs(); // refreshes the applicant counts
  };

  const handleJobCreated = (jobTitle: string) => {
    showToast(`"${jobTitle}" was saved successfully.`);
    setDashboardKey((k) => k + 1);
    loadJobs();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto z-[60] sm:max-w-md bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg border border-slate-700 flex items-center gap-3">
          <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium flex-1">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white transition-colors"
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Global Navigation */}
      <Navbar
        currentView={activeView}
        onNavigate={(view) => {
          if (isViewName(view)) {
            if (view === "find-jobs") {
              setSearchParams({ keyword: "", location: "", category: "" });
            }
            navigateTo(view);
          }
        }}
        userSession={userSession}
        onLogout={handleLogout}
        onOpenPostJob={() => setIsPostJobOpen(true)}
      />

      {/* Main Content Router */}
      <main className="flex-1">
        {activeView === "home" && (
          <>
            <Hero onSearch={handleHeroSearch} />
            <JobCategories jobs={jobs} onSelectCategory={handleSelectCategory} />
            <JobListings
              jobs={jobs}
              loading={jobsLoading}
              error={jobsError}
              onRetry={loadJobs}
              onSelectJob={(job) => setSelectedJob(job)}
              onApplyJob={handleApplyRequest}
              onViewAllJobs={() => navigateTo("find-jobs")}
            />
            <TopCompanies onSelectCompany={handleSelectCompany} />
          </>
        )}

        {activeView === "find-jobs" && (
          <FindJobsPage
            key={`${searchParams.keyword}|${searchParams.location}|${searchParams.category}`}
            jobs={jobs}
            loading={jobsLoading}
            error={jobsError}
            onRetry={loadJobs}
            initialSearch={searchParams}
            onSelectJob={(job) => setSelectedJob(job)}
            onApplyJob={handleApplyRequest}
          />
        )}

        {activeView === "login" && (
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onNavigateRegister={() => navigateTo("register")}
            onNavigateHome={() => navigateTo("home")}
          />
        )}

        {activeView === "register" && (
          <RegisterPage
            onRegisterSuccess={handleRegisterSuccess}
            onNavigateLogin={() => navigateTo("login")}
            onNavigateHome={() => navigateTo("home")}
          />
        )}

        {activeView === "notifications" && (
          <NotificationsPage
            onOpenLink={(link) => {
              if (isViewName(link)) navigateTo(link);
            }}
          />
        )}

        {/* Role-based Dashboards */}
        {activeView === "candidate-dashboard" && (
          <CandidateDashboard
            key={dashboardKey}
            userName={userSession?.name || "Candidate"}
            onBrowseJobs={() => navigateTo("find-jobs")}
            onLogout={handleLogout}
            onApplyToJob={handleApplyRequest}
          />
        )}

        {activeView === "recruiter-dashboard" && (
          <RecruiterDashboard
            key={dashboardKey}
            userName={userSession?.name || "Recruiter"}
            onLogout={handleLogout}
            onOpenPostJob={() => setIsPostJobOpen(true)}
          />
        )}

        {activeView === "admin-dashboard" && (
          <AdminDashboard userName={userSession?.name || "Admin"} onLogout={handleLogout} />
        )}
      </main>

      {/* Modals */}
      <JobDetailModal
        job={selectedJob}
        role={userSession?.role ?? null}
        onClose={() => setSelectedJob(null)}
        onApply={handleApplyRequest}
        onNotify={showToast}
      />

      <ApplyJobModal
        job={applyJob}
        applicant={userSession ? { name: userSession.name, email: userSession.email } : null}
        onClose={() => setApplyJob(null)}
        onSuccess={handleApplySuccess}
      />

      <PostJobModal
        isOpen={isPostJobOpen && userSession?.role === "RECRUITER"}
        onClose={() => setIsPostJobOpen(false)}
        onCreated={handleJobCreated}
      />

      <Footer
        onNavigate={(view) => {
          if (isViewName(view)) {
            if (view === "find-jobs") {
              setSearchParams({ keyword: "", location: "", category: "" });
            }
            navigateTo(view);
          }
        }}
      />
    </div>
  );
}