import React, { useState } from 'react';
import { Bell, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark, BrandWordmark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';
import { PWAInstallButton } from './PWAInstallButton';

export const Navbar: React.FC = () => {
  const { currentPath, navigate, currentUser, adminVerified, notifications } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navLinks = [
    { label: 'Find Jobs', path: '/jobs' },
    { label: 'Career Advice', path: '/career-advice' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const handleLinkClick = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  const getDashboardPath = () => {
    if (!currentUser) return '/login';
    if (currentUser.role === 'employer') return '/dashboard/employer';
    if (currentUser.role === 'admin' && adminVerified) return '/dashboard/admin';
    return '/dashboard/seeker';
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-2 md:gap-4 lg:gap-8">
        {/* Zone 1: Brand wordmark only, single line */}
        <button
          type="button"
          onClick={() => handleLinkClick('/')}
          className="flex items-center gap-1.5 sm:gap-2.5 text-left whitespace-nowrap min-w-0 shrink focus-visible:outline-none"
        >
          <BrandMark className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
          <BrandWordmark variant="dark" className="text-[15px] sm:text-lg lg:text-xl truncate" />
        </button>

        {/* Zone 2: concise single-line text nav links */}
        <nav
          className="hidden md:flex items-center md:gap-4 lg:gap-7 md:text-[13px] lg:text-sm type-nav text-slate-600 min-w-0"
          aria-label="Primary navigation"
        >
          {navLinks.map((item) => {
            const isActive =
              currentPath === item.path ||
              (item.path === '/jobs' && currentPath.startsWith('/jobs/')) ||
              (item.path === '/companies' && currentPath.startsWith('/companies/'));

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLinkClick(item.path)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 font-semibold transition-colors duration-150 ${
                  isActive
                    ? 'text-[#00182D] border-[#00E879]'
                    : 'border-transparent hover:text-[#00182D] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Install + Theme switch + 1 primary action */}
        <div className="hidden md:flex items-center md:gap-1.5 lg:gap-2.5 shrink-0">
          <PWAInstallButton variant="icon" />
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={() => handleLinkClick(getDashboardPath())}
            className="md:px-3.5 lg:px-5 md:py-2 lg:py-2.5 rounded-lg type-btn md:text-[13px] lg:text-sm text-white bg-[#00182D] hover:bg-[#032542] dark:bg-[#00E879] dark:text-[#00182D] dark:hover:bg-[#00D16D] transition-colors duration-150 whitespace-nowrap shrink-0 inline-flex items-center justify-center min-h-[40px]"
          >
            {currentUser ? 'My Dashboard' : 'Sign In'}
          </button>
        </div>

        {/* Mobile quick Dashboard + notifications + menu trigger */}
        <div className="md:hidden flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick(getDashboardPath())}
            className="hidden min-[380px]:inline-flex px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#00182D] hover:bg-[#032542] dark:bg-[#00E879] dark:text-[#00182D] dark:hover:bg-[#00D16D] text-white text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 transition-colors items-center justify-center min-h-[36px]"
          >
            Dashboard
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => handleLinkClick('/notifications')}
              aria-label="View notifications"
              className="relative min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-lg text-[#00182D] hover:bg-[#EAF0F4] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#047857] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-lg text-[#00182D] hover:bg-[#EAF0F4] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-1">
          {navLinks.map((item) => {
            const isActive = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLinkClick(item.path)}
                className={`w-full text-left px-3 py-2.5 rounded-lg type-nav transition-colors ${
                  isActive
                    ? 'bg-[#EAF0F4] text-[#00182D] font-bold'
                    : 'text-slate-700 font-semibold hover:bg-[#F3F6F8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-slate-100 space-y-1">
            <PWAInstallButton variant="menu-row" />
            <ThemeToggle variant="menu-row" />
          </div>
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleLinkClick(getDashboardPath())}
              className="w-full px-4 py-2.5 rounded-lg type-btn text-white bg-[#00182D] hover:bg-[#032542]"
            >
              {currentUser ? 'Open My Dashboard' : 'Sign In'}
            </button>
            {!currentUser && (
              <button
                type="button"
                onClick={() => handleLinkClick('/register')}
                className="w-full px-4 py-2.5 rounded-lg type-btn text-[#00182D] bg-[#00E879] hover:bg-[#00D16D]"
              >
                Create Account
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
