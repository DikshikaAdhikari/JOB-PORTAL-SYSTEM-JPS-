import React from "react";
import {
  Code2,
  Palette,
  Layers,
  TrendingUp,
  Cpu,
  Briefcase,
  Users,
  DollarSign,
  ArrowUpRight,
} from "lucide-react";
import { JOB_CATEGORIES, matchesCategory } from "../lib/job.ts";
import type { ApiJob, JobCategory } from "../lib/job.ts";

interface JobCategoriesProps {
  jobs: ApiJob[];
  onSelectCategory: (categoryName: string) => void;
}

export const JobCategories: React.FC<JobCategoriesProps> = ({ jobs, onSelectCategory }) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case "Code2":
        return <Code2 className="text-blue-600 dark:text-blue-400" size={24} />;
      case "Palette":
        return <Palette className="text-indigo-600 dark:text-indigo-400" size={24} />;
      case "Layers":
        return <Layers className="text-violet-600 dark:text-violet-400" size={24} />;
      case "TrendingUp":
        return <TrendingUp className="text-emerald-600 dark:text-emerald-400" size={24} />;
      case "Cpu":
        return <Cpu className="text-cyan-600 dark:text-cyan-400" size={24} />;
      case "Briefcase":
        return <Briefcase className="text-amber-600 dark:text-amber-400" size={24} />;
      case "Users":
        return <Users className="text-rose-600 dark:text-rose-400" size={24} />;
      case "DollarSign":
        return <DollarSign className="text-teal-600 dark:text-teal-400" size={24} />;
      default:
        return <Briefcase className="text-blue-600 dark:text-blue-400" size={24} />;
    }
  };

  return (
    <section className="py-16 bg-slate-50 dark:bg-[#0b0f19] border-b border-slate-200/60 dark:border-slate-800/60 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 bg-blue-100/70 dark:bg-blue-950/60 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              Explore By Discipline
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-3">
              Popular Job Categories
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1 max-w-lg">
              Browse current openings grouped by discipline.
            </p>
          </div>

          <button
            onClick={() => onSelectCategory("")}
            className="mt-4 md:mt-0 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 group cursor-pointer"
          >
            <span>View all domains</span>
            <ArrowUpRight size={16} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {JOB_CATEGORIES.map((category: JobCategory) => (
            <div
              key={category.id}
              onClick={() => onSelectCategory(category.name)}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 hover:border-blue-400 card-hover-effect cursor-pointer flex flex-col justify-between group shadow-xs"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center border border-slate-100 dark:border-slate-700 group-hover:scale-105 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40 transition-all">
                  {getIcon(category.iconName)}
                </div>
                <span className="text-slate-300 dark:text-slate-600 group-hover:text-blue-600 transition-colors">
                  <ArrowUpRight size={18} />
                </span>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base group-hover:text-blue-600 transition-colors">
                  {category.name}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                  {(() => {
                    const count = jobs.filter((j) => matchesCategory(j, category.name)).length;
                    return `${count} open position${count === 1 ? "" : "s"}`;
                  })()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default JobCategories;