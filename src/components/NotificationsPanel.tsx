import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Briefcase,
  Check,
  CheckCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppNotification } from '../types/database';

function formatNotificationDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-UG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getTypeMeta(type: AppNotification['type']) {
  switch (type) {
    case 'application':
      return {
        label: 'Application',
        icon: Briefcase,
        iconBg: 'bg-[#EAF8F2] text-[#047857]',
      };
    case 'verification':
      return {
        label: 'Verification',
        icon: ShieldCheck,
        iconBg: 'bg-sky-50 text-sky-700',
      };
    case 'job_alert':
      return {
        label: 'Job Match',
        icon: Sparkles,
        iconBg: 'bg-amber-50 text-amber-700',
      };
    default:
      return {
        label: 'Platform',
        icon: Bell,
        iconBg: 'bg-slate-100 text-[#102A43]',
      };
  }
}

export const NotificationsPanel: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead, navigate } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const visibleItems = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    return notifications;
  }, [filter, notifications]);

  const handleOpenNotification = async (item: AppNotification) => {
    if (!item.read) {
      await markNotificationRead(item.id);
    }
    if (item.linkPath) {
      navigate(item.linkPath);
    }
  };

  return (
    <div className="space-y-4 max-w-4xl w-full min-w-0">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="type-section-title text-lg sm:text-xl text-[#00182D]">
            Notifications
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
            {unreadCount > 0
              ? `${unreadCount} unread ${unreadCount === 1 ? 'update' : 'updates'}`
              : 'All caught up'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-[#F8FAFC] p-1"
            role="tablist"
            aria-label="Filter notifications"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors min-h-[36px] ${
                filter === 'all'
                  ? 'bg-white text-[#00182D] shadow-xs'
                  : 'text-slate-600 hover:text-[#00182D]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'unread'}
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors min-h-[36px] ${
                filter === 'unread'
                  ? 'bg-white text-[#00182D] shadow-xs'
                  : 'text-slate-600 hover:text-[#00182D]'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#047857] min-h-[40px]"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 sm:p-12 text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Bell className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-[#00182D]">
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            {filter === 'unread'
              ? 'You have read all recent updates. Switch to All to review past activity.'
              : 'Updates about applications, shortlisting, and account activity will appear here.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {visibleItems.map((item) => {
            const meta = getTypeMeta(item.type);
            const Icon = meta.icon;

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 transition-colors ${
                  item.read ? 'bg-white' : 'bg-[#EAF8F2]/45'
                }`}
              >
                <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBg}`}
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3">
                      <div className="flex items-start gap-2 min-w-0">
                        {!item.read && (
                          <>
                            <span
                              className="w-2 h-2 rounded-full bg-[#047857] shrink-0 mt-1.5"
                              aria-hidden="true"
                            />
                            <span className="sr-only">Unread notification: </span>
                          </>
                        )}
                        <h3
                          className={`text-sm leading-snug break-words ${
                            item.read
                              ? 'font-medium text-slate-700'
                              : 'font-semibold text-[#00182D]'
                          }`}
                        >
                          {item.title}
                        </h3>
                      </div>

                      <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                        {formatNotificationDate(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed break-words">
                      {item.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {item.linkPath && (
                        <button
                          type="button"
                          onClick={() => void handleOpenNotification(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00182D] hover:bg-[#032542] text-white text-xs font-semibold min-h-[36px]"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {!item.read && (
                        <button
                          type="button"
                          onClick={() => void markNotificationRead(item.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 min-h-[36px]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#047857]" />
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
