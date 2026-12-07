import React from 'react';
import {
  Bookmark,
  Briefcase,
  Building2,
  FileCheck2,
  Home,
  LayoutDashboard,
  LogIn,
  PlusCircle,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export type MobileNavKey =
  | 'home'
  | 'jobs'
  | 'applications'
  | 'wishlist'
  | 'profile'
  | 'dashboard'
  | 'post-job'
  | 'manage-jobs'
  | 'applicants'
  | 'companies'
  | 'signin';

interface MobileBottomNavProps {
  overrideActive?: MobileNavKey;
  onSelectTab?: (key: MobileNavKey) => void;
}

const HIDDEN_AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/register/seeker',
  '/register/employer',
  '/forgot-password',
  '/reset-password',
]);

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  overrideActive,
  onSelectTab,
}) => {
  const { currentPath, currentUser, adminVerified, navigate } = useApp();
  const cleanPath = currentPath.split('?')[0] || '/';

  // Never show mobile bottom navigation on authentication screens or unauthenticated gateway
  if (HIDDEN_AUTH_PATHS.has(cleanPath)) return null;
  if (!currentUser && (cleanPath === '/' || cleanPath === '')) return null;

  const isEmployer = currentUser?.role === 'employer';
  const isAdmin = currentUser?.role === 'admin' && adminVerified;
  const isSeeker = currentUser?.role === 'job_seeker';

  const getActiveKey = (): MobileNavKey => {
    if (overrideActive) return overrideActive;

    if (isEmployer) {
      if (cleanPath === '/post-job') return 'post-job';
      if (cleanPath === '/manage-jobs') return 'manage-jobs';
      if (cleanPath === '/applicants') return 'applicants';
      if (cleanPath === '/company-profile') return 'profile';
      if (cleanPath === '/dashboard/employer') return 'dashboard';
      return 'dashboard';
    }

    if (isSeeker) {
      if (cleanPath === '/home' || cleanPath === '/' || cleanPath === '') return 'home';
      if (cleanPath === '/jobs' || cleanPath.startsWith('/jobs/')) return 'jobs';
      if (cleanPath === '/applications') return 'applications';
      if (cleanPath === '/wishlist') return 'wishlist';
      if (cleanPath === '/profile' || cleanPath === '/dashboard/seeker') return 'profile';
      return 'home';
    }

    if (isAdmin) {
      if (cleanPath === '/dashboard/admin') return 'dashboard';
      if (cleanPath === '/jobs' || cleanPath.startsWith('/jobs/')) return 'jobs';
      if (cleanPath === '/companies' || cleanPath.startsWith('/companies/')) return 'companies';
      return 'home';
    }

    // Unauthenticated public browsing
    if (cleanPath === '/jobs' || cleanPath.startsWith('/jobs/')) return 'jobs';
    if (cleanPath === '/companies' || cleanPath.startsWith('/companies/')) return 'companies';
    if (cleanPath === '/home') return 'home';
    return 'home';
  };

  const activeKey = getActiveKey();

  const items: Array<{
    key: MobileNavKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    path: string;
  }> = isEmployer
    ? [
        { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard/employer' },
        { key: 'post-job', label: 'Post a Job', icon: PlusCircle, path: '/post-job' },
        { key: 'manage-jobs', label: 'Manage Jobs', icon: Briefcase, path: '/manage-jobs' },
        { key: 'applicants', label: 'Applicants', icon: Users, path: '/applicants' },
        { key: 'profile', label: 'Profile', icon: Building2, path: '/company-profile' },
      ]
    : isSeeker
      ? [
          { key: 'home', label: 'Home', icon: Home, path: '/home' },
          { key: 'jobs', label: 'Find Jobs', icon: Briefcase, path: '/jobs' },
          { key: 'applications', label: 'Applications', icon: FileCheck2, path: '/applications' },
          { key: 'wishlist', label: 'Saved Jobs', icon: Bookmark, path: '/wishlist' },
          { key: 'profile', label: 'Profile', icon: User, path: '/profile' },
        ]
      : isAdmin
        ? [
            { key: 'dashboard', label: 'Console', icon: ShieldCheck, path: '/dashboard/admin' },
            { key: 'home', label: 'Home', icon: Home, path: '/home' },
            { key: 'jobs', label: 'Find Jobs', icon: Briefcase, path: '/jobs' },
            { key: 'companies', label: 'Companies', icon: Building2, path: '/companies' },
          ]
        : [
            { key: 'home', label: 'Home', icon: Home, path: '/home' },
            { key: 'jobs', label: 'Find Jobs', icon: Briefcase, path: '/jobs' },
            { key: 'companies', label: 'Companies', icon: Building2, path: '/companies' },
            { key: 'signin', label: 'Sign In', icon: LogIn, path: '/' },
          ];

  const handlePress = (item: (typeof items)[number]) => {
    if (onSelectTab) {
      onSelectTab(item.key);
    }
    navigate(item.path);
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#111827] border-t border-slate-800 pb-[env(safe-area-inset-bottom)] [transform:translateZ(0)]"
    >
      <div
        className={`grid ${items.length === 4 ? 'grid-cols-4' : 'grid-cols-5'} h-[64px] max-w-lg mx-auto`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handlePress(item)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[56px] px-0.5 min-w-0 transition-colors duration-150 ${
                isActive ? 'text-[#3B82F6]' : 'text-[#9CA3AF] hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[10px] font-medium leading-tight tracking-tight truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
