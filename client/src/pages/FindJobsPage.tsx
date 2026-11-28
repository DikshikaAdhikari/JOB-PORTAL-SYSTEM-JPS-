import React, { useState } from "react";
import { Search, MapPin, Briefcase, AlertCircle, RefreshCw } from "lucide-react";
import { JOB_CATEGORIES, badgeClass, companyInitials, matchesCategory, timeAgo, workplaceOf } from "../lib/job.ts";
import type { ApiJob } from "../lib/job.ts";
import { useTheme } from "../context/ThemeContext";

interface FindJobsPageProps {
  jobs: ApiJob[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  initialSearch: { keyword: string; location: string; category: string };
  onSelectJob: (job: ApiJob) => void;
  onApplyJob: (job: ApiJob) => void;
}

export const FindJobsPage: React.FC<FindJobsPageProps> = ({
  jobs,
  loading,
  error,
  onRetry,
  initialSearch,
  onSelectJob,
  onApplyJob,
}) => {
  const [keyword, setKeyword] = useState(initialSearch.keyword || "");
  const [location, setLocation] = useState(initialSearch.location || "");
  const [category, setCategory] = useState(initialSearch.category || "");
  const [workplaceType, setWorkplaceType] = useState<string>("All");
  const { settings } = useTheme();

  const kw = keyword.trim().toLowerCase();
  const loc = location.trim().toLowerCase();

  const filteredJobs = jobs.filter((job) => {
    const matchesKeyword =
      !kw ||
      job.title.toLowerCase().includes(kw) ||
      (job.company?.name ?? "").toLowerCase().includes(kw) ||
      job.description.toLowerCase().includes(kw);
    const matchesLocation = !loc || (job.location ?? "").toLowerCase().includes(loc);
    const matchesWorkplace = workplaceType === "All" || workplaceOf(job) === workplaceType;
    return matchesKeyword && matchesLocation && matchesCategory(job, category) && matchesWorkplace;
  });

  const hasFilters = keyword || location || category || workplaceType !== "All";

  return (
    <div className="bg-slate-50 dark:bg-[#0b0f19] min-h-screen py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 bg-blue-100/70 dark:bg-blue-950/60 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-900">
            Live Opportunities
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2.5">
            Find Your Next Role
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browse open positions posted by employers on JPS.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <Search size={18} style={{ color: settings.accentColor }} className="shrink-0" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Job title, skill, or company"
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white outline-none placeholder-slate-400 font-medium"
              />
            </div>

            <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <MapPin size={18} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, region, or 'Remote'"
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white outline-none placeholder-slate-400 font-medium"
              />
            </div>

            <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <Briefcase size={18} className="text-slate-400 shrink-0" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-700 dark:text-slate-300 outline-none font-medium cursor-pointer"
              >
                <option value="">All Categories</option>
                {JOB_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="font-bold text-slate-500 uppercase tracking-wider">Workplace:</span>
            {["All", "Remote", "Hybrid"].map((type) => (
              <button
                key={type}
                onClick={() => setWorkplaceType(type)}
                className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                  workplaceType === type
                    ? "bg-[#172554] dark:bg-blue-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                }`}
              >
                {type}
              </button>
            ))}

            {hasFilters && (
              <button
                onClick={() => {
                  setKeyword("");
                  setLocation("");
                  setCategory("");
                  setWorkplaceType("All");
                }}
                className="ml-auto text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {!loading && !error && (
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4">
            Showing <span className="text-slate-900 dark:text-white font-bold">{filteredJobs.length}</span> of {jobs.length} positions
          </p>
        )}

        <div className="space-y-3.5">
          {loading &&
            [0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            ))}

          {!loading && error && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-10 text-center">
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
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-12 text-center border border-slate-200/80 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {jobs.length === 0 ? "No job openings have been posted yet." : "No jobs match your filters."}
              </p>
              {jobs.length > 0 && <p className="text-xs text-slate-400 mt-1">Try a broader search term or location.</p>}
            </div>
          )}

          {!loading &&
            !error &&
            filteredJobs.map((job) => {
              const companyName = job.company?.name ?? "Company";
              const workplace = workplaceOf(job);
              return (
                <div
                  key={job.id}
                  onClick={() => onSelectJob(job)}
                  className="group bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 border border-slate-200/90 dark:border-slate-800 hover:border-blue-400/80 rounded-2xl p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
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
      </div>
    </div>
  );
};

export default FindJobsPage;