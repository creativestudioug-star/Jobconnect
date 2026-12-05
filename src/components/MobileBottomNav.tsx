import React from 'react';
import { Bookmark, Briefcase, Home, PlusCircle, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export type MobileNavKey = 'home' | 'jobs' | 'post-job' | 'wishlist' | 'profile';

interface MobileBottomNavProps {
  overrideActive?: MobileNavKey;
  onSelectTab?: (key: MobileNavKey) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  overrideActive,
  onSelectTab,
}) => {
  const { currentPath, navigate } = useApp();

  const getActiveKey = (): MobileNavKey => {
    if (overrideActive) return overrideActive;
    if (currentPath === '/' || currentPath === '') return 'home';
    if (currentPath === '/jobs' || currentPath.startsWith('/jobs/')) return 'jobs';
    if (currentPath === '/post-job' || currentPath === '/dashboard/employer') return 'post-job';
    if (currentPath === '/wishlist') return 'wishlist';
    if (currentPath === '/profile' || currentPath === '/dashboard/seeker') return 'profile';
    return 'home';
  };

  const activeKey = getActiveKey();

  const items: Array<{
    key: MobileNavKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    path: string;
  }> = [
    { key: 'home', label: 'Home', icon: Home, path: '/' },
    { key: 'jobs', label: 'Jobs', icon: Briefcase, path: '/jobs' },
    { key: 'post-job', label: 'Post Job', icon: PlusCircle, path: '/post-job' },
    { key: 'wishlist', label: 'Wishlist', icon: Bookmark, path: '/wishlist' },
    { key: 'profile', label: 'Profile', icon: User, path: '/profile' },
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
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#111827] border-t border-slate-800 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-[62px] max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handlePress(item)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 px-1 transition-colors duration-150 ${
                isActive ? 'text-[#3B82F6]' : 'text-[#9CA3AF] hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
