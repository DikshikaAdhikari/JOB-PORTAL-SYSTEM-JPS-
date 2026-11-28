import React, { useState } from "react";
import { X, CheckCircle, AlertCircle, UserCircle2 } from "lucide-react";
import { ApiError, apiRequest } from "../lib/api";
import type { ApiJob } from "../lib/job.ts";

interface ApplyJobModalProps {
  job: ApiJob | null;
  applicant: { name: string; email: string } | null;
  onClose: () => void;
  onSuccess: (jobTitle: string) => void;
}

export const ApplyJobModal: React.FC<ApplyJobModalProps> = ({ job, applicant, onClose, onSuccess }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  if (!job) return null;

  const handleClose = () => {
    setError("");
    setAlreadyApplied(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");
    setIsSubmitting(true);

    try {
      await apiRequest("/applications", { method: "POST", body: { jobId: job.id } });
      onSuccess(job.title);
      handleClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setAlreadyApplied(true);
        setError("You have already applied to this job. You can track it in your dashboard.");
      } else {
        setError(err instanceof Error ? err.message : "Could not submit your application. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2.5 py-0.5 rounded-full">
              Apply
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 truncate">{job.title}</h2>
            <p className="text-xs text-slate-500 font-medium truncate">
              at {job.company?.name ?? "Company"}
              {job.location ? ` · ${job.location}` : ""}
            </p>
          </div>

          <button
            onClick={handleClose}
            className="w-8 h-8 shrink-0 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3">
            <UserCircle2 size={28} className="text-slate-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{applicant?.name ?? "Your account"}</p>
              <p className="text-xs text-slate-500 truncate">{applicant?.email}</p>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Your application is sent with your JPS candidate profile (name, phone, bio and skills). Keep it up to
                date in your dashboard under <span className="font-semibold">Profile</span> before applying.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-800 cursor-pointer"
            >
              {alreadyApplied ? "Close" : "Cancel"}
            </button>
            {!alreadyApplied && (
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#0f172a] hover:bg-blue-900 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Submitting...</span>
                ) : (
                  <>
                    <CheckCircle size={15} />
                    <span>Submit Application</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyJobModal;