import React, { useCallback, useEffect, useState } from "react";
import { MapPin, ArrowUpRight, Building2 } from "lucide-react";
import { apiRequest } from "../lib/api";
import { badgeClass, companyInitials } from "../lib/job.ts";
import type { ApiCompany } from "../lib/job.ts";

interface CompanyWithJobs extends ApiCompany {
  jobs?: { id: string }[];
}

interface TopCompaniesProps {
  onSelectCompany: (company: { id: string; name: string }) => void;
}

export const TopCompanies: React.FC<TopCompaniesProps> = ({ onSelectCompany }) => {
  const [companies, setCompanies] = useState<CompanyWithJobs[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<{ success: boolean; data: CompanyWithJobs[] }>("/companies");
      const withOpenJobs = (Array.isArray(res.data) ? res.data : [])
        .filter((c) => (c.jobs?.length ?? 0) > 0)
        .sort((a, b) => (b.jobs?.length ?? 0) - (a.jobs?.length ?? 0))
        .slice(0, 8);
      setCompanies(withOpenJobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load companies.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section id="companies-section" className="py-20 bg-white dark:bg-[#0b0f19] border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-3 py-1 rounded-full">
            Hiring Now
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-3">
            Companies With Open Roles
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
            Employers currently hiring on JPS. Select one to see its openings.
          </p>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="text-center rounded-2xl border border-rose-200 bg-rose-50 p-8">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <button onClick={load} className="mt-3 text-xs font-bold text-rose-700 underline cursor-pointer">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && companies.length === 0 && (
          <div className="text-center rounded-2xl border border-slate-200 dark:border-slate-800 p-10">
            <Building2 className="mx-auto text-slate-300 mb-2" size={28} />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              No companies have open roles right now.
            </p>
          </div>
        )}

        {!loading && !error && companies.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {companies.map((company) => (
              <button
                key={company.id}
                type="button"
                onClick={() => onSelectCompany({ id: company.id, name: company.name })}
                className="text-left bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 hover:border-blue-400 cursor-pointer flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center text-base font-black mb-4 ${badgeClass(company.name)}`}
                  >
                    {companyInitials(company.name)}
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg group-hover:text-blue-700 transition-colors">
                    {company.name}
                  </h3>
                  {company.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                      {company.description}
                    </p>
                  )}
                  {company.location && (
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 font-medium">
                      <MapPin size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{company.location}</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    {company.jobs?.length ?? 0} Open Role{(company.jobs?.length ?? 0) === 1 ? "" : "s"}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 group-hover:text-blue-600 flex items-center gap-1">
                    <span>Explore</span>
                    <ArrowUpRight size={13} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default TopCompanies;