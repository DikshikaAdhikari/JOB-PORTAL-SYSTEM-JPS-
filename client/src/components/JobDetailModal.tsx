import React, { useEffect, useState } from "react";
import { X, Building2, MapPin, Clock, Share2, Globe, Bookmark, BookmarkCheck, Users } from "lucide-react";
import { apiRequest } from "../lib/api";
import { badgeClass, companyInitials, timeAgo, workplaceOf } from "../lib/job.ts";
import type { ApiJob } from "../lib/job.ts";

interface JobDetailModalProps {
  job: ApiJob | null;
  /** The logged-in user's role, or null when signed out. */
  role: string | null;
  onClose: () => void;
  onApply: (job: ApiJob) => void;
  onNotify: (message: string) => void;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({ job, role, onClose, onApply, onNotify }) => {
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const jobId = job?.id ?? null;
  const isCandidate = role === "CANDIDATE";

  // Candidates: find out whether this job is already bookmarked.
  useEffect(() => {
    setIsSaved(false);
    if (!jobId || !isCandidate) return;
    let cancelled = false;
    apiRequest<{ success: boolean; data: { jobId: string }[] }>("/jobs/saved/my")
      .then((res) => {
        if (!cancelled) setIsSaved(res.data.some((s) => s.jobId === jobId));
      })
      .catch(() => {
        /* the save button simply starts as "not saved" */
      });
    return () => {
      cancelled = true;
    };
  }, [jobId, isCandidate]);

  if (!job) return null;

  const companyName = job.company?.name ?? "Company";
  const workplace = workplaceOf(job);

  const handleToggleSave = async () => {
    setSaving(true);
    try {
      const res = await apiRequest<{ success: boolean; isSaved: boolean }>(`/jobs/${job.id}/save`, { method: "POST" });
      setIsSaved(res.isSaved);
      onNotify(res.isSaved ? "Job saved to your bookmarks." : "Job removed from your bookmarks.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not update saved jobs.");
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/#find-jobs`);
      onNotify("Link copied to clipboard.");
    } catch {
      onNotify("Could not copy the link. Please copy it from the address bar.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 sm:p-8 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center text-lg font-black shrink-0 ${badgeClass(companyName)}`}
            >
              {companyInitials(companyName)}
            </div>

            <div className="flex-1 pr-10">
              {workplace && (
                <span className="inline-block text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 mb-1.5">
                  {workplace}
                </span>
              )}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {job.title}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium mt-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <Building2 size={15} className="text-slate-400" />
                  <span>{companyName}</span>
                </div>
                {job.location && (
                  <div className="flex items-center gap-1">
                    <MapPin size={14} className="text-slate-400" />
                    <span>{job.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-1 text-slate-400">
                  <Clock size={13} />
                  <span>Posted {timeAgo(job.createdAt)}</span>
                </div>
                {typeof job._count?.applications === "number" && (
                  <div className="flex items-center gap-1 text-slate-400">
                    <Users size={13} />
                    <span>
                      {job._count.applications} applicant{job._count.applications === 1 ? "" : "s"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block">Compensation</span>
              <p className="text-xl font-black text-slate-900 dark:text-white">{job.salary || "Not specified"}</p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleShare}
                className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Copy link"
                aria-label="Copy link"
              >
                <Share2 size={16} />
              </button>

              {isCandidate && (
                <button
                  onClick={handleToggleSave}
                  disabled={saving}
                  className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                  title={isSaved ? "Remove from saved" : "Save job"}
                  aria-label={isSaved ? "Remove from saved" : "Save job"}
                >
                  {isSaved ? <BookmarkCheck size={16} className="text-blue-600" /> : <Bookmark size={16} />}
                </button>
              )}

              {(role === null || isCandidate) && (
                <button
                  onClick={() => onApply(job)}
                  className="bg-[#0f172a] hover:bg-blue-900 text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-md transition-all cursor-pointer active:scale-95"
                >
                  {role === null ? "Sign in to apply" : "Apply for this Position"}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-7 max-h-[55vh] overflow-y-auto">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
              About this role
            </h3>
            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed whitespace-pre-line break-words">
              {job.description}
            </p>
          </div>

          {(job.company?.description || job.company?.website) && (
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
                About {companyName}
              </h3>
              {job.company?.description && (
                <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed whitespace-pre-line break-words">
                  {job.company.description}
                </p>
              )}
              {job.company?.website && /^https?:\/\//i.test(job.company.website) && (
                <a
                  href={job.company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline mt-2"
                >
                  <Globe size={14} /> Company website
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobDetailModal;