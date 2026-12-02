import React, { useState } from "react";
import { Briefcase, Send, CheckCircle2, X } from "lucide-react";

interface FooterProps {
  onNavigate?: (view: string) => void;
}

const INFO_CONTENT: Record<string, { title: string; body: string }> = {
  about: {
    title: "About JPS (Job Portal System)",
    body: "JPS connects candidates and employers directly based on demonstrated skills, structured applications, and transparent hiring stages.",
  },
  contact: {
    title: "Contact & Support",
    body: "For account assistance, employer verification, or platform inquiries, please reach out to your organization's JPS administrator.",
  },
  help: {
    title: "Help Center",
    body: "Candidates can browse open roles, upload a PDF/DOC/DOCX CV, and track application status in real time. Employers can post jobs, review CVs, and shortlist applicants from their dashboard.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "Your profile details and uploaded CVs are shared only with employers when you apply to a role. CVs are served via private, short-lived links.",
  },
  terms: {
    title: "Terms of Service",
    body: "Employers must post genuine open roles and treat candidate information confidentially. Accounts that violate platform rules may be suspended.",
  },
  security: {
    title: "Security Center",
    body: "JPS uses hashed passwords, short-lived JWT access tokens, refresh token verification, and role-based access control on every API endpoint.",
  },
};

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [infoKey, setInfoKey] = useState<string | null>(null);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  const scrollToSection = (sectionId: string) => {
    if (onNavigate) onNavigate("home");
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const activeInfo = infoKey ? INFO_CONTENT[infoKey] : null;

  return (
    <footer className="bg-[#0f172a] text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10 pb-12 border-b border-slate-800/80">
          {/* Brand & Mission matching user Image 3 */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
                <Briefcase size={18} />
              </div>
              <span className="text-2xl font-black text-white tracking-tight">
                JPS<span className="text-blue-500">.</span>
              </span>
            </div>

            <p className="text-slate-400 text-sm leading-relaxed max-w-sm mb-6">
              Matching people to work based on what they can actually do, not what their resume keywords say. Built for modern engineers, designers, and innovators.
            </p>

            {/* Newsletter input */}
            <form onSubmit={handleSubscribe} className="space-y-2 max-w-sm">
              <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block">
                Get Weekly Curated Job Drops
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@work.com"
                  required
                  className="bg-slate-800/80 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500 w-full"
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Send size={15} />
                </button>
              </div>
              {subscribed && (
                <p className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
                  <CheckCircle2 size={13} /> You're on the list for new job notifications!
                </p>
              )}
            </form>
          </div>

          {/* Candidates Column */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4 tracking-tight">Candidates</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate?.("find-jobs")} className="hover:text-white transition-colors cursor-pointer">
                  Explore Jobs
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection("jobs")} className="hover:text-white transition-colors cursor-pointer">
                  Latest Openings
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection("companies-section")} className="hover:text-white transition-colors cursor-pointer">
                  Hiring Companies
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.("register")} className="hover:text-white transition-colors cursor-pointer">
                  Create Candidate Profile
                </button>
              </li>
            </ul>
          </div>

          {/* Company Column */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4 tracking-tight">Platform</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => setInfoKey("about")} className="hover:text-white transition-colors cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.("find-jobs")} className="hover:text-white transition-colors cursor-pointer">
                  Open Roles
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setInfoKey("contact")} className="hover:text-white transition-colors cursor-pointer">
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Resources Column */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4 tracking-tight">Resources</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate?.("register")} className="hover:text-white transition-colors cursor-pointer">
                  For Employers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.("login")} className="hover:text-white transition-colors cursor-pointer">
                  Sign In
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setInfoKey("help")} className="hover:text-white transition-colors cursor-pointer">
                  Help Center
                </button>
              </li>
            </ul>
          </div>

          {/* Legal Column */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4 tracking-tight">Legal</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => setInfoKey("privacy")} className="hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setInfoKey("terms")} className="hover:text-white transition-colors cursor-pointer">
                  Terms of Service
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setInfoKey("security")} className="hover:text-white transition-colors cursor-pointer">
                  Security Center
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 JPS (Job Portal System). All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setInfoKey("privacy")} className="hover:text-white transition-colors font-medium cursor-pointer">
              Privacy
            </button>
            <button type="button" onClick={() => setInfoKey("terms")} className="hover:text-white transition-colors font-medium cursor-pointer">
              Terms
            </button>
            <button type="button" onClick={() => setInfoKey("security")} className="hover:text-white transition-colors font-medium cursor-pointer">
              Security
            </button>
          </div>
        </div>
      </div>

      {activeInfo && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInfoKey(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold">{activeInfo.title}</h3>
              <button
                type="button"
                onClick={() => setInfoKey(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{activeInfo.body}</p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoKey(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
