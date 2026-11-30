import React, { useEffect, useRef, useState } from "react";
import { X, CheckCircle, AlertCircle, UserCircle2, FileText, UploadCloud, Trash2 } from "lucide-react";
import { ApiError, apiRequest } from "../lib/api";
import { CV_ACCEPT, formatFileSize, validateCvFile } from "../lib/cv";
import type { ApiJob } from "../lib/jobs";

interface ApplyJobModalProps {
  job: ApiJob | null;
  applicant: { name: string; email: string } | null;
  onClose: () => void;
  onSuccess: (jobTitle: string) => void;
}

interface ProfileSummary {
  hasResume: boolean;
  resumeName: string | null;
}

const MAX_COVER = 3000;

export const ApplyJobModal: React.FC<ApplyJobModalProps> = ({ job, applicant, onClose, onSuccess }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const jobId = job?.id ?? null;

  // Find out whether the candidate already has a default CV saved in their profile.
  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    setProfile(null);
    setProfileLoading(true);
    apiRequest<{ success: boolean; data: { hasResume: boolean; resumeName: string | null } }>("/candidates/me")
      .then((res) => {
        if (!cancelled) setProfile({ hasResume: res.data.hasResume, resumeName: res.data.resumeName });
      })
      .catch(() => {
        if (!cancelled) setProfile({ hasResume: false, resumeName: null });
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  if (!job) return null;

  const reset = () => {
    setError("");
    setAlreadyApplied(false);
    setCoverLetter("");
    setFile(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!chosen) return;
    const problem = validateCvFile(chosen);
    if (problem) {
      setFile(null);
      setError(problem);
      return;
    }
    setError("");
    setFile(chosen);
  };

  const hasAnyCv = Boolean(file) || Boolean(profile?.hasResume);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!hasAnyCv) {
      setError("Please attach your CV (PDF, DOC or DOCX, up to 5 MB) to apply.");
      return;
    }
    if (coverLetter.length > MAX_COVER) {
      setError(`Cover letter must be ${MAX_COVER} characters or fewer.`);
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const form = new FormData();
      form.append("jobId", job.id);
      if (coverLetter.trim()) form.append("coverLetter", coverLetter.trim());
      if (file) form.append("cv", file);

      await apiRequest("/applications", { method: "POST", body: form });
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
            </div>
          </div>

          {!alreadyApplied && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  CV / Resume <span className="text-red-500">*</span>
                </label>

                <input ref={fileInput} type="file" accept={CV_ACCEPT} onChange={handleFile} className="hidden" />

                {file ? (
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-900">
                    <FileText size={20} className="text-emerald-600 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{file.name}</p>
                      <p className="text-[11px] text-slate-500">{formatFileSize(file.size)} · will be used for this application</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Remove selected file"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ) : profileLoading ? (
                  <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                ) : profile?.hasResume ? (
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-900">
                    <FileText size={20} className="text-blue-600 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {profile.resumeName ?? "Saved CV"}
                      </p>
                      <p className="text-[11px] text-slate-500">Your saved profile CV will be sent</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      className="text-xs font-bold text-blue-600 hover:underline cursor-pointer shrink-0"
                    >
                      Use another
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-400 rounded-xl p-5 text-center cursor-pointer"
                  >
                    <UploadCloud size={24} className="mx-auto text-slate-400 mb-1" />
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">Choose your CV</span>
                    <span className="block text-[11px] text-slate-400">PDF, DOC or DOCX · max 5 MB</span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Cover letter <span className="text-slate-400 font-medium">(optional)</span>
                </label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  maxLength={MAX_COVER}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Tell the employer why you are a great fit..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600 resize-none"
                />
                <p className="text-[11px] text-slate-400 text-right">
                  {coverLetter.length}/{MAX_COVER}
                </p>
              </div>
            </>
          )}

          <div className="pt-1 flex items-center justify-end gap-3">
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