import React, { useState } from "react";
import { X, PlusCircle, CheckCircle2, AlertCircle } from "lucide-react";
import { apiRequest } from "../lib/api";

interface PostJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after the backend has saved the job, so lists can reload. */
  onCreated: (jobTitle: string) => void;
}

const EMPTY_FORM = { title: "", location: "", salary: "", description: "", status: "OPEN" };

export const PostJobModal: React.FC<PostJobModalProps> = ({ isOpen, onClose, onCreated }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const update = (key: keyof typeof EMPTY_FORM, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleClose = () => {
    setForm(EMPTY_FORM);
    setError("");
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const title = form.title.trim();
    const description = form.description.trim();
    if (!title) return setError("Job title is required.");
    if (title.length > 200) return setError("Job title must be 200 characters or fewer.");
    if (!description) return setError("Job description is required.");
    if (description.length > 10000) return setError("Job description must be 10,000 characters or fewer.");
    if (form.location.length > 200) return setError("Location must be 200 characters or fewer.");
    if (form.salary.length > 100) return setError("Salary must be 100 characters or fewer.");

    setError("");
    setSubmitting(true);
    try {
      await apiRequest("/jobs", {
        method: "POST",
        body: {
          title,
          description,
          location: form.location.trim(),
          salary: form.salary.trim(),
          status: form.status,
        },
      });
      setSubmitted(true);
      onCreated(title);
      window.setTimeout(handleClose, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish the job. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-600";

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2.5 py-0.5 rounded-full">
              For Employers
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">Publish a New Job Opening</h2>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {submitted ? (
          <div className="p-12 text-center">
            <CheckCircle2 size={48} className="text-emerald-500 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              {form.status === "DRAFT" ? "Draft saved" : "Job published"}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {form.status === "DRAFT"
                ? "Open it from your dashboard when you are ready to publish."
                : "Your role is now live in the job listings."}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Job Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                maxLength={200}
                onChange={(e) => update("title", e.target.value)}
                placeholder="e.g. Senior Backend Engineer"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Location</label>
                <input
                  type="text"
                  value={form.location}
                  maxLength={200}
                  onChange={(e) => update("location", e.target.value)}
                  placeholder="e.g. Kathmandu, or Remote"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Salary</label>
                <input
                  type="text"
                  value={form.salary}
                  maxLength={100}
                  onChange={(e) => update("salary", e.target.value)}
                  placeholder="e.g. NPR 80,000 – 120,000 / month"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Visibility</label>
              <select value={form.status} onChange={(e) => update("status", e.target.value)} className={inputClass}>
                <option value="OPEN">Publish now (OPEN)</option>
                <option value="DRAFT">Save as draft (hidden)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Role Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={5}
                value={form.description}
                maxLength={10000}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Responsibilities, requirements, benefits..."
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#0f172a] hover:bg-blue-900 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <PlusCircle size={15} />
                <span>{submitting ? "Saving..." : form.status === "DRAFT" ? "Save Draft" : "Publish Listing"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default PostJobModal;