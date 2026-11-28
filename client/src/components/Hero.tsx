import React, { useState } from "react";
import { Search, MapPin, Briefcase, ArrowRight } from "lucide-react";
import { JOB_CATEGORIES } from "../lib/job.ts";
import { useTheme } from "../context/ThemeContext";

interface HeroProps {
  onSearch: (params: { keyword: string; location: string; category: string }) => void;
}

export const Hero: React.FC<HeroProps> = ({ onSearch }) => {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const { settings } = useTheme();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({ keyword, location, category });
  };

  const handleQuickTag = (tag: string) => {
    setKeyword(tag);
    onSearch({ keyword: tag, location, category });
  };

  return (
    <section
      className="text-white py-16 md:py-24 border-b border-slate-200/20 relative overflow-hidden transition-colors"
      style={{
        background: `linear-gradient(135deg, ${settings.primaryColor} 0%, #1e1b4b 100%)`,
      }}
    >
      {/* Background radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none opacity-30">
        <div
          className="w-96 h-96 rounded-full blur-3xl absolute -top-10 left-10"
          style={{ backgroundColor: settings.accentColor }}
        />
        <div
          className="w-96 h-96 rounded-full blur-3xl absolute -bottom-10 right-10"
          style={{ backgroundColor: settings.secondaryAccent }}
        />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        {/* Main Title */}
        <h1 className="text-3xl sm:text-4xl md:text-6xl font-black tracking-tight leading-tight">
          Find your next tech role based on{" "}
          <span
            className="relative inline-block px-2 py-1 rounded-lg"
            style={{ color: settings.accentColor }}
          >
             YOUR SKILLS
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed">
          Connect directly with verified tech recruiters and companies hiring candidates based on demonstrated ability and portfolio work.
        </p>

        {/* Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 text-slate-800 flex flex-col md:flex-row gap-2.5 items-stretch max-w-4xl mx-auto text-left"
        >
          {/* Keyword Input */}
          <div className="flex-1 flex items-center gap-3 px-3.5 py-2 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800">
            <Search size={18} style={{ color: settings.accentColor }} className="shrink-0" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Job title, keyword, or skills..."
              className="w-full bg-transparent text-slate-900 dark:text-white placeholder-slate-400 text-sm outline-none font-medium"
            />
          </div>

          {/* Location Input */}
          <div className="flex-1 flex items-center gap-3 px-3.5 py-2 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800">
            <MapPin size={18} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or 'Remote'"
              className="w-full bg-transparent text-slate-900 dark:text-white placeholder-slate-400 text-sm outline-none font-medium"
            />
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center gap-2 px-3.5 py-2 md:w-52">
            <Briefcase size={17} className="text-slate-400 shrink-0" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-transparent text-slate-700 dark:text-slate-300 text-sm outline-none cursor-pointer font-medium"
            >
              <option value="" className="text-slate-900">All Disciplines</option>
              {JOB_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name} className="text-slate-900">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            style={{ backgroundColor: settings.accentColor }}
            className="hover:opacity-90 text-white font-bold text-sm px-7 py-3 rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Search</span>
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Popular Quick Search Tags */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs text-slate-400">
          <span className="font-semibold text-slate-300">Trending roles:</span>
          {["React", "Node.js", "Remote", "Python", "UI/UX", "Full Stack", "TypeScript"].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleQuickTag(tag)}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 transition cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
