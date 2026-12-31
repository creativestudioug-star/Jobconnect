import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  CreditCard,
  Flag,
  FolderTree,
  Headphones,
  Layers,
  LayoutDashboard,
  Megaphone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatUgx } from '../services/repository';
import { SubscriptionPlanTier } from '../types/database';
import { DashboardNavItem, DashboardShell } from '../components/DashboardShell';
import { AdminAdsManager } from '../components/AdminAdsManager';
import { AdminSupportManager } from '../components/AdminSupportManager';
import { AdminTaxonomyManager } from '../components/AdminTaxonomyManager';
import { NotificationsPanel } from '../components/NotificationsPanel';
import { SUPPORT_UPDATED_EVENT, supportService } from '../services/supportService';
import { BRAND } from '../config/brand';

interface AdminDashboardProps {
  initialTab?: string;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ initialTab = 'overview' }) => {
  const {
    currentUser,
    dataLoading,
    users,
    companies,
    jobs,
    sectors,
    resolveSectorForJob,
    applications,
    reportedJobs,
    subscriptions,
    invoices,
    verifyEmployer,
    approveJob,
    updateUserStatus,
    resolveReport,
    updateSubscriptionPlan,
    markInvoicePaid,
    notifications,
    refreshData,
  } = useApp();

  const [activeTab, setActiveTab] = useState(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [openSupportCount, setOpenSupportCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadOpenSupport = async () => {
      try {
        const list = await supportService.fetchAllTickets();
        if (active) {
          setOpenSupportCount(list.filter((t) => t.status === 'open').length);
        }
      } catch {
        // Ignore transient count fetch errors
      }
    };
    void loadOpenSupport();
    const onUpdated = () => void loadOpenSupport();
    window.addEventListener(SUPPORT_UPDATED_EVENT, onUpdated);
    return () => {
      active = false;
      window.removeEventListener(SUPPORT_UPDATED_EVENT, onUpdated);
    };
  }, []);

  const pendingEmployers = companies.filter((c) => c.verificationStatus === 'pending').length;
  const pendingJobs = jobs.filter((j) => j.approvalStatus === 'pending').length;
  const openReports = reportedJobs.filter((r) => r.status === 'open').length;
  const activeJobsCount = jobs.filter((j) => j.approvalStatus === 'approved').length;

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (q && !`${u.fullName} ${u.email} ${u.location}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, userSearch, userRoleFilter]);

  const regionalStats = useMemo(() => {
    const regions = ['Kampala', 'Mbarara', 'Jinja', 'Gulu', 'Entebbe', 'Remote Uganda'];
    return regions.map((r) => ({
      region: r,
      count: jobs.filter((j) => j.location === r).length,
    }));
  }, [jobs]);

  const topSectors = useMemo(() => {
    const countsBySectorId = new Map<string, number>();
    for (const job of jobs) {
      const resolved = resolveSectorForJob(job);
      if (resolved) {
        countsBySectorId.set(resolved.id, (countsBySectorId.get(resolved.id) || 0) + 1);
      }
    }
    return sectors
      .map((sec) => ({
        id: sec.id,
        name: sec.name,
        count: countsBySectorId.get(sec.id) || 0,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 6);
  }, [jobs, resolveSectorForJob, sectors]);

  const navItems: DashboardNavItem[] = [
    { id: 'overview', label: 'Analytics & KPIs', icon: LayoutDashboard },
    {
      id: 'employers',
      label: 'Employer Verification',
      icon: Building2,
      badgeCount: pendingEmployers,
    },
    { id: 'jobs', label: 'Job Approvals', icon: Briefcase, badgeCount: pendingJobs },
    { id: 'taxonomy', label: 'Sectors & Titles', icon: FolderTree },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'reports', label: 'Reported Jobs', icon: Flag, badgeCount: openReports },
    {
      id: 'support',
      label: 'Support Inbox',
      icon: Headphones,
      badgeCount: openSupportCount,
    },
    { id: 'advertising', label: 'Advertising', icon: Megaphone },
    { id: 'subscriptions', label: 'Subscriptions', icon: Layers },
    { id: 'payments', label: 'Payment Ledger', icon: CreditCard },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badgeCount: unreadNotificationsCount,
    },
  ];

  return (
    <DashboardShell
      roleLabel="Administrator"
      userName={currentUser?.fullName || 'Administrator'}
      userSubtitle={`${BRAND.name} Platform Operations`}
      avatarUrl={currentUser?.avatarUrl}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      mobileNavActive="profile"
      primaryAction={
        <button
          type="button"
          onClick={() => void refreshData()}
          disabled={dataLoading}
          aria-label="Refresh data"
          title="Refresh Data"
          className="inline-flex items-center justify-center gap-1.5 min-h-[38px] min-w-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-xs sm:text-sm font-semibold text-[#102A43] whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${dataLoading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh Data</span>
        </button>
      }
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Platform KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Total Users</p>
              <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                {users.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Candidates & employer accounts</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Total Employers</p>
              <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                {companies.length}
              </p>
              <p className="text-[11px] text-[#047857] mt-1">
                {companies.filter((c) => c.verificationStatus === 'verified').length} URSB verified
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Active Jobs</p>
              <p className="text-2xl font-semibold text-[#047857] tabular-nums mt-1">
                {activeJobsCount}
              </p>
              <p className="text-[11px] text-amber-700 mt-1">{pendingJobs} awaiting approval</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Total Applications</p>
              <p className="text-2xl font-semibold text-[#102A43] tabular-nums mt-1">
                {applications.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">{openReports} open job reports</p>
            </div>
          </div>

          {/* Website Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 min-w-0 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#102A43] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#047857]" />
                  Vacancy Distribution by Uganda Region
                </h2>
                <span className="text-xs font-medium text-slate-500">Live Catalog</span>
              </div>
              <div className="space-y-3">
                {regionalStats.map((item) => {
                  const pct = jobs.length > 0 ? Math.round((item.count / jobs.length) * 100) : 0;
                  return (
                    <div key={item.region} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#102A43]">{item.region}</span>
                        <span className="tabular-nums text-slate-600">
                          {item.count} jobs ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#102A43] rounded-full"
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#102A43]">
                Sector Demand & Hiring Pipeline
              </h2>
              <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Shortlisted & Interviewed</p>
                  <p className="text-xl font-semibold text-[#102A43] tabular-nums">
                    {
                      applications.filter(
                        (a) => a.status === 'shortlisted' || a.status === 'interview'
                      ).length
                    }
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Shortlist Conversion</p>
                  <p className="text-xl font-semibold text-[#047857] tabular-nums">
                    {applications.length > 0
                      ? `${Math.round(
                          (applications.filter(
                            (a) => a.status === 'shortlisted' || a.status === 'interview'
                          ).length /
                            applications.length) *
                            100
                        )}%`
                      : '0%'}
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                {topSectors.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No sector data loaded yet. Manage sectors under Sectors &amp; Titles.
                  </p>
                ) : (
                  topSectors.map((sec) => (
                    <div key={sec.id} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 truncate pr-2">{sec.name}</span>
                      <span className="font-semibold text-[#102A43] tabular-nums shrink-0">
                        {sec.count} listings
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'employers' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-[#102A43]">
              Employer Verification Queue
            </h2>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {companies.map((comp) => (
              <div key={comp.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#102A43] break-words">{comp.name}</p>
                    <p className="text-xs text-slate-500 break-all">{comp.email}</p>
                  </div>
                  {comp.verificationStatus === 'verified' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                      Verified
                    </span>
                  ) : comp.verificationStatus === 'pending' ? (
                    <span className="text-xs font-semibold text-amber-700 shrink-0">Pending</span>
                  ) : (
                    <span className="text-xs font-semibold text-red-600 shrink-0">Rejected</span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  <span className="font-mono">{comp.ursbNumber}</span> · {comp.industry} · {comp.location}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {comp.verificationStatus !== 'verified' && (
                    <button
                      type="button"
                      onClick={() => verifyEmployer(comp.id, 'verified')}
                      className="px-3 py-2 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-xs font-semibold min-h-[40px]"
                    >
                      Verify Employer
                    </button>
                  )}
                  {comp.verificationStatus !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => verifyEmployer(comp.id, 'rejected')}
                      className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-red-600 hover:bg-red-50 min-h-[40px]"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F7FA] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Company</th>
                  <th className="px-4 py-3">URSB Reg No.</th>
                  <th className="px-4 py-3">Industry & City</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((comp) => (
                  <tr key={comp.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#102A43]">{comp.name}</p>
                      <p className="text-xs text-slate-500">{comp.email}</p>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-slate-700">{comp.ursbNumber}</td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      {comp.industry} · {comp.location}
                    </td>
                    <td className="px-4 py-4">
                      {comp.verificationStatus === 'verified' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                          <ShieldCheck className="w-4 h-4" />
                          Verified
                        </span>
                      ) : comp.verificationStatus === 'pending' ? (
                        <span className="text-xs font-semibold text-amber-700">Pending Review</span>
                      ) : (
                        <span className="text-xs font-semibold text-red-600">Rejected</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      {comp.verificationStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => verifyEmployer(comp.id, 'verified')}
                          className="px-3 py-1.5 rounded-lg bg-[#047857] hover:bg-[#036348] text-white text-xs font-semibold"
                        >
                          Verify Employer
                        </button>
                      )}
                      {comp.verificationStatus !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => verifyEmployer(comp.id, 'rejected')}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'jobs' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-[#102A43]">
              Job Approval & Moderation ({jobs.length})
            </h2>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {jobs.map((job) => {
              const comp = companies.find((c) => c.id === job.companyId);
              return (
                <div key={job.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#102A43] break-words">{job.title}</p>
                      <p className="text-xs text-slate-500">
                        {comp?.name} · {job.category} · {job.location}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize shrink-0 ${
                        job.approvalStatus === 'approved'
                          ? 'text-[#047857]'
                          : job.approvalStatus === 'pending'
                            ? 'text-amber-700'
                            : 'text-red-600'
                      }`}
                    >
                      {job.approvalStatus}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-700 tabular-nums">{job.salaryDisplay}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {job.approvalStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => approveJob(job.id, 'approved')}
                        className="px-3 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold min-h-[40px]"
                      >
                        Approve
                      </button>
                    )}
                    {job.approvalStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => approveJob(job.id, 'rejected')}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-red-600 text-xs font-semibold hover:bg-red-50 min-h-[40px]"
                      >
                        Decline
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F7FA] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Vacancy Title</th>
                  <th className="px-4 py-3">Employer</th>
                  <th className="px-4 py-3">Salary</th>
                  <th className="px-4 py-3">Moderation Status</th>
                  <th className="px-6 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => {
                  const comp = companies.find((c) => c.id === job.companyId);
                  return (
                    <tr key={job.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-[#102A43]">{job.title}</p>
                        <p className="text-xs text-slate-500">
                          {job.category} · {job.location}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-700">{comp?.name}</td>
                      <td className="px-4 py-4 font-mono text-xs tabular-nums">
                        {job.salaryDisplay}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`text-xs font-semibold capitalize ${
                            job.approvalStatus === 'approved'
                              ? 'text-[#047857]'
                              : job.approvalStatus === 'pending'
                                ? 'text-amber-700'
                                : 'text-red-600'
                          }`}
                        >
                          {job.approvalStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        {job.approvalStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => approveJob(job.id, 'approved')}
                            className="px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold"
                          >
                            Approve
                          </button>
                        )}
                        {job.approvalStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => approveJob(job.id, 'rejected')}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                          >
                            Decline
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search user name, email, or city..."
              className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm"
            />
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white sm:w-48"
            >
              <option value="all">All Roles</option>
              <option value="job_seeker">Job Seekers</option>
              <option value="employer">Employers</option>
              <option value="admin">Administrators</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="md:hidden divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <div key={u.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#102A43] break-words">{u.fullName}</p>
                      <p className="text-xs text-slate-500 break-all">{u.email}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize shrink-0 ${
                        u.status === 'active'
                          ? 'text-[#047857]'
                          : u.status === 'pending'
                            ? 'text-amber-700'
                            : 'text-red-600'
                      }`}
                    >
                      {u.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="capitalize">
                      {u.role.replace('_', ' ')} · {u.location}
                    </span>
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateUserStatus(
                            u.id,
                            u.status === 'suspended' ? 'active' : 'suspended'
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50 min-h-[36px]"
                      >
                        {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F4F7FA] text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Account Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-[#102A43]">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-4 text-xs font-medium capitalize text-slate-700">
                        {u.role.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600">{u.location}</td>
                      <td className="px-4 py-4">
                        <span
                          className={`text-xs font-semibold capitalize ${
                            u.status === 'active'
                              ? 'text-[#047857]'
                              : u.status === 'pending'
                                ? 'text-amber-700'
                                : 'text-red-600'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateUserStatus(
                                u.id,
                                u.status === 'suspended' ? 'active' : 'suspended'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                          >
                            {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-4">
          {reportedJobs.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-600">
              No reported jobs in the moderation queue.
            </div>
          ) : (
            reportedJobs.map((rep) => (
              <div
                key={rep.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    <span className="font-semibold text-[#102A43]">{rep.reason}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-500">{rep.reportedAt}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#102A43]">
                    {rep.jobTitle} — {rep.companyName}
                  </h3>
                  <p className="text-sm text-slate-600">{rep.details}</p>
                  <p className="text-xs text-slate-500">Reported by: {rep.reportedByEmail}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {rep.status === 'open' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => resolveReport(rep.id, 'dismiss')}
                        className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                      >
                        Dismiss Report
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveReport(rep.id, 'remove_job')}
                        className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                      >
                        Remove Listing
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] capitalize">
                      <CheckCircle2 className="w-4 h-4" />
                      {rep.status}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'subscriptions' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-[#102A43]">
              Employer Subscription Plans
            </h2>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {subscriptions.map((sub) => (
              <div key={sub.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-[#102A43]">{sub.companyName}</p>
                    <p className="text-xs text-[#047857] font-semibold">{sub.plan} Plan</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#102A43] tabular-nums">
                    {formatUgx(sub.monthlyFeeUgx)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-mono tabular-nums">
                    Slots: {sub.jobSlotsUsed} / {sub.jobSlotsLimit} · Renewal {sub.renewalDate}
                  </span>
                  <select
                    value={sub.plan}
                    onChange={(e) =>
                      updateSubscriptionPlan(sub.id, e.target.value as SubscriptionPlanTier)
                    }
                    aria-label={`Change plan for ${sub.companyName}`}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-[#102A43] bg-white min-h-[38px]"
                  >
                    <option value="Starter">Starter (Free)</option>
                    <option value="Growth">Growth (UGX 350,000)</option>
                    <option value="Enterprise">Enterprise (UGX 1,200,000)</option>
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F7FA] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Employer</th>
                  <th className="px-4 py-3">Current Plan</th>
                  <th className="px-4 py-3">Monthly Fee</th>
                  <th className="px-4 py-3">Job Slots</th>
                  <th className="px-4 py-3">Renewal</th>
                  <th className="px-6 py-3 text-right">Change Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-6 py-4 font-semibold text-[#102A43]">{sub.companyName}</td>
                    <td className="px-4 py-4 font-semibold text-[#047857]">{sub.plan}</td>
                    <td className="px-4 py-4 font-mono text-xs tabular-nums">
                      {formatUgx(sub.monthlyFeeUgx)}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs tabular-nums">
                      {sub.jobSlotsUsed} / {sub.jobSlotsLimit}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-slate-600">
                      {sub.renewalDate}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <select
                        value={sub.plan}
                        onChange={(e) =>
                          updateSubscriptionPlan(sub.id, e.target.value as SubscriptionPlanTier)
                        }
                        aria-label={`Change plan for ${sub.companyName}`}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#102A43] bg-white"
                      >
                        <option value="Starter">Starter (Free)</option>
                        <option value="Growth">Growth (UGX 350,000)</option>
                        <option value="Enterprise">Enterprise (UGX 1,200,000)</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#102A43]">
                Employer Invoice & Settlement Ledger
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track bank EFT, MTN MoMo Business, and Airtel Money employer invoice settlements.
              </p>
            </div>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {invoices.map((inv) => (
              <div key={inv.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#102A43] tabular-nums">{inv.invoiceNumber}</p>
                    <p className="font-semibold text-sm text-[#102A43] mt-0.5">{inv.companyName}</p>
                    <p className="text-xs text-slate-500">
                      {inv.plan} Plan · {inv.paymentChannel}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-[#102A43] tabular-nums">
                      {formatUgx(inv.amountUgx)}
                    </p>
                    <span
                      className={`text-xs font-semibold ${
                        inv.status === 'paid'
                          ? 'text-[#047857]'
                          : inv.status === 'pending_verification'
                            ? 'text-amber-700'
                            : 'text-red-600'
                      }`}
                    >
                      {inv.status === 'paid'
                        ? 'Paid'
                        : inv.status === 'pending_verification'
                          ? 'Pending'
                          : 'Overdue'}
                    </span>
                  </div>
                </div>
                {inv.status !== 'paid' && (
                  <button
                    type="button"
                    onClick={() => markInvoicePaid(inv.id)}
                    className="w-full py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold min-h-[40px]"
                  >
                    Confirm Receipt
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F7FA] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Invoice</th>
                  <th className="px-4 py-3">Employer</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-[#102A43]">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-[#102A43]">{inv.companyName}</p>
                      <p className="text-xs text-slate-500">{inv.plan} Plan</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">{inv.paymentChannel}</td>
                    <td className="px-4 py-4 font-mono text-xs font-semibold tabular-nums">
                      {formatUgx(inv.amountUgx)}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`text-xs font-semibold ${
                          inv.status === 'paid'
                            ? 'text-[#047857]'
                            : inv.status === 'pending_verification'
                              ? 'text-amber-700'
                              : 'text-red-600'
                        }`}
                      >
                        {inv.status === 'paid'
                          ? 'Paid'
                          : inv.status === 'pending_verification'
                            ? 'Pending Verification'
                            : 'Overdue'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {inv.status !== 'paid' ? (
                        <button
                          type="button"
                          onClick={() => markInvoicePaid(inv.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold"
                        >
                          Confirm Receipt
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Reconciled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'taxonomy' && <AdminTaxonomyManager />}

      {activeTab === 'advertising' && <AdminAdsManager />}

      {activeTab === 'support' && <AdminSupportManager />}

      {activeTab === 'notifications' && <NotificationsPanel />}
    </DashboardShell>
  );
};
