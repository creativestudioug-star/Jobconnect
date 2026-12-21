import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, MapPin, Search, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CompanyLogo } from '../components/BrandMark';
import { SearchableCombobox } from '../components/SearchableCombobox';

export const BrowseCompaniesPage: React.FC = () => {
  const { companies, jobs, sectors, sectorJobCounts, navigate, setSearchIntent } = useApp();
  const [query, setQuery] = useState('');
  const [selectedSectorId, setSelectedSectorId] = useState('');

  const activeSectors = useMemo(() => sectors.filter((s) => s.isActive), [sectors]);

  const approvedJobs = useMemo(
    () => jobs.filter((j) => j.approvalStatus === 'approved'),
    [jobs]
  );

  const verifiedCount = useMemo(
    () => companies.filter((c) => c.verificationStatus === 'verified').length,
    [companies]
  );

  const selectedSector = useMemo(
    () => activeSectors.find((s) => s.id === selectedSectorId) || null,
    [activeSectors, selectedSectorId]
  );

  const filteredCompanies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      if (q && !`${c.name} ${c.industry} ${c.location}`.toLowerCase().includes(q)) return false;
      if (selectedSector) {
        const matchesId = c.sectorId === selectedSector.id;
        const matchesName =
          c.industry.trim().toLowerCase() === selectedSector.name.trim().toLowerCase();
        if (!matchesId && !matchesName) return false;
      }
      return true;
    });
  }, [companies, query, selectedSector]);

  return (
    <div>
      {/* Full-Bleed Dark Navy Header */}
      <section className="bg-[#00182D] text-white py-7 sm:py-9 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="type-eyebrow text-[#00E879]">
                URSB-Checked Organizations
              </p>
              <h1 className="type-page-title text-white mt-1.5">
                Verified Ugandan Employers
              </h1>
              <p className="type-support text-slate-300 mt-1.5 max-w-2xl">
                Discover leading banks, telecom operators, fintech innovators, and regional
                enterprises actively hiring across Uganda.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm shrink-0">
              <div>
                <span className="text-lg font-bold text-[#00E879] tabular-nums">
                  {companies.length}
                </span>{' '}
                <span className="text-slate-300">Employers</span>
              </div>
              <div className="h-4 w-px bg-white/15" aria-hidden="true" />
              <div>
                <span className="text-lg font-bold text-[#00E879] tabular-nums">
                  {verifiedCount}
                </span>{' '}
                <span className="text-slate-300">Verified</span>
              </div>
              <div className="h-4 w-px bg-white/15" aria-hidden="true" />
              <div>
                <span className="text-lg font-bold text-[#00E879] tabular-nums">
                  {approvedJobs.length}
                </span>{' '}
                <span className="text-slate-300">Open Roles</span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <div className="bg-white rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search company name or city (e.g. SafeBoda, Kampala)..."
                aria-label="Search employers"
                className="w-full text-sm text-[#00182D] placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <div className="sm:w-72">
              <SearchableCombobox
                ariaLabel="Filter by industry sector"
                options={activeSectors.map((s) => ({
                  value: s.id,
                  label: s.name,
                  count: sectorJobCounts[s.id] || 0,
                }))}
                value={selectedSectorId}
                onChange={setSelectedSectorId}
                allOptionLabel="All Industries"
                placeholder="All Industries"
                searchPlaceholder="Search sectors..."
                clearable
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory Grid */}
      <section className="bg-[#F3F6F8] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {filteredCompanies.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200/90 p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#00182D] text-[#00E879] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="type-card-title text-[#00182D]">
                    {companies.length === 0
                      ? 'Employer Directory Ready for Onboarding'
                      : 'No employers matched your search'}
                  </h2>
                  <p className="type-support text-slate-600 mt-1">
                    {companies.length === 0
                      ? 'Ugandan organizations can register their company profile for URSB verification.'
                      : 'Try clearing your search term or selecting All Industries.'}
                  </p>
                </div>
              </div>
              {query || selectedSectorId ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedSectorId('');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#00182D] text-white type-btn whitespace-nowrap shrink-0"
                >
                  Reset Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/register/employer')}
                  className="px-5 py-2.5 rounded-lg bg-[#00E879] hover:bg-[#00D16D] text-[#00182D] type-btn whitespace-nowrap shrink-0"
                >
                  Register Company
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCompanies.map((company) => {
                const openCount = approvedJobs.filter((j) => j.companyId === company.id).length;

                return (
                  <article
                    key={company.id}
                    onClick={() => navigate(`/companies/${company.id}`)}
                    className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:border-[#00182D] hover:shadow-md transition-all duration-150 p-5 flex flex-col justify-between cursor-pointer"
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
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                            <ShieldCheck className="w-4 h-4" />
                            Verified
                          </span>
                        ) : company.isSample ? (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-medium">
                            Sample Organization
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-amber-700">
                            Verification Pending
                          </span>
                        )}
                      </div>

                      <h2 className="type-card-title text-[#00182D] mt-3.5">
                        {company.name}
                      </h2>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        {company.industry}
                      </p>
                      <p className="type-support text-slate-600 mt-2.5 line-clamp-3">
                        {company.summary}
                      </p>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {company.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {company.size}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#047857] shrink-0">
                        <span className="tabular-nums">{openCount}</span> open
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Sectors & Employer Onboarding Strip */}
      <section className="bg-[#EAF0F4] py-8 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="type-section-title text-[#00182D]">
                Browse Open Roles by Industry Sector
              </h2>
              <p className="type-support text-slate-600 mt-0.5">
                Jump straight to active vacancies across Uganda’s core hiring sectors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/register/employer')}
              className="px-5 py-2.5 rounded-lg bg-[#00182D] hover:bg-[#032542] text-white type-btn whitespace-nowrap shrink-0"
            >
              Register Your Organization
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeSectors.map((sector) => {
              const count = sectorJobCounts[sector.id] || 0;
              return (
                <button
                  key={sector.id}
                  type="button"
                  onClick={() => {
                    setSearchIntent({ category: sector.name, sectorId: sector.id });
                    navigate('/jobs');
                  }}
                  className="bg-white rounded-xl border border-slate-200/80 hover:border-[#00182D] px-4 py-3 text-left flex items-center justify-between gap-2 transition-colors group"
                >
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-sm font-semibold text-[#00182D] group-hover:text-[#047857] truncate">
                      {sector.name}
                    </span>
                    <span className="block text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {count} {count === 1 ? 'vacancy' : 'vacancies'}
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#00182D] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
