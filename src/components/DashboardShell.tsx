import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bell, Check, LogOut, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark, BrandWordmark } from './BrandMark';
import { ResilientImage } from './ResilientImage';
import { MobileBottomNav, MobileNavKey } from './MobileBottomNav';
import { ThemeToggle } from './ThemeToggle';

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface DashboardShellProps {
  roleLabel: string;
  userName: string;
  userSubtitle: string;
  avatarUrl?: string;
  navItems: DashboardNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  primaryAction?: React.ReactNode;
  mobileNavActive?: MobileNavKey;
  children: React.ReactNode;
}

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const diffMins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMins < 1) return 'Now';
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;
  return d.toLocaleDateString('en-UG', { day: 'numeric', month: 'short' });
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  roleLabel,
  userName,
  userSubtitle,
  avatarUrl,
  navItems,
  activeTab,
  onTabChange,
  primaryAction,
  mobileNavActive,
  children,
}) => {
  const { navigate, logout, currentUser, notifications, markNotificationRead, markAllNotificationsRead } =
    useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeNav = navItems.find((n) => n.id === activeTab);
  const hasNotificationsTab = navItems.some((n) => n.id === 'notifications');

  // Lock background page scroll while mobile sidebar drawer is open
  useEffect(() => {
    if (!sidebarOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [sidebarOpen]);

  // Close drawer or notification panel on Escape key
  useEffect(() => {
    if (!sidebarOpen && !notifOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen, notifOpen]);

  const handleNavClick = (id: string) => {
    onTabChange(id);
    setSidebarOpen(false);
  };

  const handleViewAllNotifications = () => {
    setNotifOpen(false);
    setSidebarOpen(false);
    if (hasNotificationsTab) {
      onTabChange('notifications');
    } else {
      navigate('/notifications');
    }
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-[#00182D] text-white">
      <div className="px-5 h-16 shrink-0 flex items-center justify-between border-b border-[#032542]">
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            navigate('/');
          }}
          className="flex items-center gap-2.5 text-left min-w-0"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <BrandWordmark variant="light" className="text-lg" />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 -mr-2"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role Context */}
      <div className="px-5 py-4 shrink-0 border-b border-[#032542] flex items-center gap-3">
        {avatarUrl ? (
          <ResilientImage
            src={avatarUrl}
            alt={userName}
            className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-[#047857] text-white font-semibold flex items-center justify-center shrink-0">
            {userName[0]}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#00E879]">{roleLabel}</p>
          <p className="text-sm font-semibold text-white truncate">{userName}</p>
          <p className="text-xs font-normal text-slate-300 truncate">{userSubtitle}</p>
        </div>
      </div>

      {/* Scrollable Navigation Links */}
      <nav
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3 py-4 pb-6 space-y-1"
        aria-label={`${roleLabel} navigation`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-colors min-h-[44px] ${
                isActive
                  ? 'bg-[#047857] text-white font-semibold'
                  : 'text-slate-300 font-medium hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums px-1.5 py-0.5 rounded shrink-0 ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Pinned Bottom Account & Sign Out Footer */}
      <div className="shrink-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-[#032542] space-y-2.5 bg-[#00182D]">
        {currentUser && (
          <p className="text-[11px] font-normal text-slate-400 truncate">
            Signed in as <span className="text-slate-200 font-medium">{currentUser.email}</span>
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Site
          </button>
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              void logout();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-red-300 min-h-[36px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="min-h-dvh bg-[#F3F6F8] flex flex-col lg:flex-row overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#00182D] focus:text-[#00E879] focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        {/* Desktop Independent Scrollable Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 bg-[#00182D]">
          <div className="sticky top-0 h-[100dvh] overflow-hidden">{renderSidebarContent()}</div>
        </aside>

      {/* Mobile Sidebar Drawer (above MobileBottomNav z-50) */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-[55] lg:hidden flex" role="dialog" aria-modal="true" aria-label="Workspace navigation">
          <div
            className="fixed inset-0 bg-[#00182D]/60 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-[100dvh] z-10 shadow-2xl overflow-hidden">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 h-14 md:h-16 px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-lg text-[#00182D] hover:bg-slate-100 -ml-1 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 font-medium hidden sm:inline shrink-0">
                {roleLabel}
              </span>
              <span className="text-slate-300 hidden sm:inline shrink-0">/</span>
              <h1 className="font-display text-sm sm:text-base font-semibold text-[#00182D] tracking-[-0.01em] truncate">
                {activeNav?.label || (activeTab === 'notifications' ? 'Notifications' : 'Overview')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <ThemeToggle variant="icon" />
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Workspace notifications"
                aria-expanded={notifOpen}
                className="relative min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:text-[#00182D] hover:bg-slate-50 transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#047857] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="region"
                    aria-label="Notifications"
                    className="fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+3.75rem)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#00182D]">
                        Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllNotificationsRead()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] hover:underline py-1"
                        >
                          <Check className="w-3 h-3" />
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-[60dvh] sm:max-h-80 overflow-y-auto overscroll-contain divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-xs text-slate-500 text-center">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              void markNotificationRead(item.id);
                              if (item.linkPath) {
                                setNotifOpen(false);
                                navigate(item.linkPath);
                              }
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                              item.read ? 'bg-white text-slate-600' : 'bg-[#EAF8F2]/40'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2 min-w-0">
                              <div className="flex items-start gap-2 min-w-0">
                                {!item.read && (
                                  <span className="w-2 h-2 rounded-full bg-[#047857] shrink-0 mt-1.5" />
                                )}
                                <p
                                  className={`text-xs break-words ${
                                    item.read
                                      ? 'font-medium text-slate-700'
                                      : 'font-semibold text-[#102A43]'
                                  }`}
                                >
                                  {item.title}
                                </p>
                              </div>
                              <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                                {formatShortTime(item.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed break-words">
                              {item.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>

                    <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleViewAllNotifications}
                        className="text-xs font-semibold text-[#047857] hover:underline py-1"
                      >
                        View all notifications →
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-medium text-slate-500 hover:text-[#102A43] py-1"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {primaryAction && <div className="shrink-0">{primaryAction}</div>}
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 sm:p-8 pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-8 max-w-6xl w-full mx-auto min-w-0 focus:outline-none"
        >
          {children}
        </main>
        </div>
      </div>

      <MobileBottomNav overrideActive={mobileNavActive} />
    </>
  );
};
