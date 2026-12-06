import React, { useState } from 'react';
import { ArrowLeft, Bell, Check, LogOut, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark, BrandWordmark } from './BrandMark';
import { ResilientImage } from './ResilientImage';
import { MobileBottomNav, MobileNavKey } from './MobileBottomNav';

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

  const handleNavClick = (id: string) => {
    onTabChange(id);
    setSidebarOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#00182D] text-white">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#032542]">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 text-left"
        >
          <BrandMark className="w-7 h-7" />
          <BrandWordmark variant="light" className="text-lg" />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-slate-300 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role Context */}
      <div className="px-5 py-4 border-b border-[#032542] flex items-center gap-3">
        {avatarUrl ? (
          <ResilientImage
            src={avatarUrl}
            alt={userName}
            className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-[#08A66A] text-white font-semibold flex items-center justify-center shrink-0">
            {userName[0]}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#00E879]">{roleLabel}</p>
          <p className="text-sm font-semibold text-white truncate">{userName}</p>
          <p className="text-xs font-normal text-slate-300 truncate">{userSubtitle}</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label={`${roleLabel} navigation`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-[#08A66A] text-white font-semibold'
                  : 'text-slate-300 font-medium hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums px-1.5 py-0.5 rounded ${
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

      {/* Bottom Account & Navigation Actions */}
      <div className="p-4 border-t border-[#032542] space-y-2.5">
        {currentUser && (
          <p className="text-[11px] font-normal text-slate-400 truncate">
            Signed in as <span className="text-slate-200 font-medium">{currentUser.email}</span>
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Site
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-red-300"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F6F8] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#00182D]/60"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{renderSidebarContent()}</div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 h-14 md:h-16 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden p-2 rounded-lg text-[#00182D] hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 font-medium hidden sm:inline">{roleLabel}</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-[#00182D] tracking-[-0.01em] truncate">
                {activeNav?.label || 'Overview'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Workspace notifications"
                className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#00182D] hover:bg-slate-50 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#08A66A] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl border border-slate-200 shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#00182D]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllNotificationsRead()}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#08A66A] hover:underline"
                      >
                        <Check className="w-3 h-3" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => void markNotificationRead(item.id)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                            item.read ? 'opacity-70' : 'bg-[#EAF8F2]/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#102A43]">{item.title}</p>
                            {!item.read && (
                              <span className="w-2 h-2 rounded-full bg-[#08A66A] shrink-0 mt-1" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {item.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {primaryAction && <div className="shrink-0">{primaryAction}</div>}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      <MobileBottomNav overrideActive={mobileNavActive} />
    </div>
  );
};
