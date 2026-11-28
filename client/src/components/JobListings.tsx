import React, { useState } from "react";
import { MapPin, CheckCircle2, ArrowRight, AlertCircle, RefreshCw } from "lucide-react";
import { badgeClass, companyInitials, matchesCategory, timeAgo, workplaceOf } from "../lib/job.ts";
import type { ApiJob } from "../lib/job.ts";
import { useTheme } from "../context/ThemeContext";

interface JobListingsProps {
  jobs: ApiJob[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onSelectJob: (job: ApiJob) => void;
  onApplyJob: (job: ApiJob) => void;
  onViewAllJobs: () => void;
}

type Filter = "all" | "remote" | "engineering" | "design";

export const JobListings: React.FC<JobListingsProps> = ({
  jobs,
  loading,
  error,
  onRetry,
  onSelectJob,
  onApplyJob,
  onViewAllJobs,
}) => {
  const [filter, setFilter] = useState<Filter>("all");
  const { settings } = useTheme();

  const filteredJobs = jobs.filter((job) => {
    if (filter === "remote") return workplaceOf(job) === "Remote";
    if (filter === "engineering") return matchesCategory(job, "Engineering");
    if (filter === "design") return matchesCategory(job, "Design");
    return true;
  });

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All Roles" },
    { id: "remote", label: "Remote" },
    { id: "engineering", label: "Software & Engineering" },
    { id: "design", label: "UI/UX & Design" },
  ];

  return (
    <section id="jobs" className="py-20 bg-white dark:bg-[#0b0f19] border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/60 dark:border-blue-900/60 text-blue-800 dark:text-blue-300 text-xs font-bold uppercase tracking-wider mb-2">
              <CheckCircle2 size={13} className="text-blue-600 dark:text-blue-400" />
              <span>Latest Openings</span>
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Fresh opportunities, posted by real employers
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Live roles from companies hiring on JPS right now.
            </p>
          </div>

          <button
            onClick={onViewAllJobs}
            style={{ color: settings.accentColor }}
            className="text-sm font-bold flex items-center gap-1.5 transition hover:opacity-80 self-start sm:self-auto cursor-pointer group"
          >
            <span>See all jobs</span>
            <span className="group-hover:translate-x-1 transition-transform">↗</span>
          </button>
        </div>

        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
          {filters.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? "bg-[#172554] dark:bg-blue-600 text-white shadow-md"
                  : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3.5 max-w-4xl mx-auto">
          {loading && (
            <>
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-8 text-center">
              <AlertCircle className="mx-auto text-rose-500 mb-2" size={28} />
              <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>
              <button
                onClick={onRetry}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900 text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
              >
                <RefreshCw size={14} /> Try again
              </button>
            </div>
          )}

          {!loading && !error && filteredJobs.length === 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {jobs.length === 0 ? "No job openings have been posted yet." : "No openings match this filter."}
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            filteredJobs.slice(0, 5).map((job) => {
              const companyName = job.company?.name ?? "Company";
              const workplace = workplaceOf(job);
              return (
                <div
                  key={job.id}
                  onClick={() => onSelectJob(job)}
                  className="group bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 border border-slate-200/90 dark:border-slate-800 hover:border-blue-400/80 rounded-2xl p-4 sm:p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-black shrink-0 ${badgeClass(companyName)}`}
                    >
                      {companyInitials(companyName)}
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-slate-900 dark:text-white font-bold text-base sm:text-lg tracking-tight group-hover:text-blue-600 transition-colors truncate">
                        {job.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-y-1 gap-x-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{companyName}</span>
                        {job.location && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                              <MapPin size={13} className="text-slate-400" />
                              {job.location}
                            </span>
                          </>
                        )}
                        {workplace && (
                          <span className="font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-full text-xs">
                            {workplace}
                          </span>
                        )}
                        <span>·</span>
                        <span>{timeAgo(job.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    <p className="text-slate-900 dark:text-white font-bold text-sm tracking-tight">
                      {job.salary || "Salary not specified"}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onApplyJob(job);
                      }}
                      style={{ backgroundColor: settings.primaryColor }}
                      className="hover:opacity-90 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full cursor-pointer transition-all shadow-sm active:scale-95"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              );
            })}
        </div>

        <div className="text-center mt-10">
          <button
            onClick={onViewAllJobs}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 hover:border-slate-400 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-sm shadow-xs transition cursor-pointer"
          >
            <span>Explore All Available Openings</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
};

export default JobListings;