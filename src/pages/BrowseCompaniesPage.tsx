import React, { useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search, ShieldCheck, Users } from 'lucide-react';
import { JOB_CATEGORIES } from '../data/constants';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from '../components/BrandMark';

export const BrowseCompaniesPage: React.FC = () => {
  const { companies, jobs, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState('All');

  const filteredCompanies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      if (q && !`${c.name} ${c.industry} ${c.location}`.toLowerCase().includes(q)) return false;
      if (industry !== 'All' && c.industry !== industry) return false;
      return true;
    });
  }, [companies, query, industry]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-[#102A43] rounded-2xl p-6 sm:p-8 text-white mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Verified Ugandan Employers
        </h1>
        <p className="text-sm text-slate-300 mt-1 max-w-2xl">
          Discover leading banks, telecom operators, fintech innovators, and regional enterprises
          actively hiring across Uganda.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="bg-white rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 flex-1">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company name or city (e.g. SafeBoda, Kampala)..."
              className="w-full text-sm text-[#102A43] placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            aria-label="Filter by industry"
            className="bg-white rounded-xl px-4 py-2.5 text-sm text-[#102A43] font-medium focus:outline-none sm:w-64"
          >
            <option value="All">All Industries</option>
            {JOB_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredCompanies.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <h2 className="font-display text-lg font-bold text-[#102A43]">No employers matched</h2>
          <p className="text-sm text-slate-600 mt-1">
            Try clearing your search or selecting All Industries.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIndustry('All');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCompanies.map((company) => {
            const openCount = jobs.filter(
              (j) => j.companyId === company.id && j.approvalStatus === 'approved'
            ).length;

            return (
              <article
                key={company.id}
                onClick={() => navigate(`/companies/${company.id}`)}
                className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all duration-150 p-6 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <CompanyLogo
                      logoKey={company.logoKey}
                      logoUrl={company.logoUrl}
                      name={company.name}
                      brandColor={company.brandColor}
                      size="md"
                    />
                    {company.verificationStatus === 'verified' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08A66A]">
                        <ShieldCheck className="w-4 h-4" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-amber-700">
                        Verification Pending
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#102A43] mt-4">
                    {company.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{company.industry}</p>
                  <p className="text-sm text-slate-600 mt-3 line-clamp-3 leading-relaxed">
                    {company.summary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {company.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {company.size}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#08A66A]">
                    <span className="font-mono tabular-nums">{openCount}</span> open
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
