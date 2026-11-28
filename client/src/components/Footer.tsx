import React, { useState } from "react";
import { Briefcase, Send, CheckCircle2 } from "lucide-react";

export const Footer: React.FC = () => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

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
              <li><a href="#jobs" className="hover:text-white transition-colors">Explore Jobs</a></li>
              <li><a href="#employees-section" className="hover:text-white transition-colors">Browse Recruiters</a></li>
              <li><a href="#salaries" className="hover:text-white transition-colors">Salary Calculator</a></li>
              <li><a href="#companies-section" className="hover:text-white transition-colors">Company Reviews</a></li>
            </ul>
          </div>

          {/* Company Column (matching Image 3) */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4 tracking-tight">Company</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><a href="#about" className="hover:text-white transition-colors">About Us</a></li>
              <li><a href="#careers" className="hover:text-white transition-colors">Careers</a></li>
              <li><a href="#press" className="hover:text-white transition-colors">Press & News</a></li>
              <li><a href="#contact" className="hover:text-white transition-colors">Contact</a></li>
            </ul>
          </div>

          {/* Resources Column (matching Image 3) */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4 tracking-tight">Resources</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><a href="#blog" className="hover:text-white transition-colors">Blog</a></li>
              <li><a href="#guides" className="hover:text-white transition-colors">Career Guides</a></li>
              <li><a href="#employers" className="hover:text-white transition-colors">For Employers</a></li>
              <li><a href="#help" className="hover:text-white transition-colors">Help Center</a></li>
            </ul>
          </div>

          {/* Legal Column (matching Image 3) */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4 tracking-tight">Legal</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><a href="#privacy" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#terms" className="hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#cookies" className="hover:text-white transition-colors">Cookie Preferences</a></li>
              <li><a href="#security" className="hover:text-white transition-colors">Security Center</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar matching Image 3 */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 JPS (Job Portal System). All rights reserved.</p>
          <div className="flex items-center gap-6">
            {["Twitter", "LinkedIn", "Instagram", "GitHub"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="hover:text-white transition-colors font-medium"
              >
                {item}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
