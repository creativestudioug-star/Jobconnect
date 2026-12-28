import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ToastMessage, ToastTone, useApp } from '../context/AppContext';
import { getToastRole, hasTopAppHeader } from '../services/toastConfig';

export { hasTopAppHeader };

export function getToastToneMeta(tone: ToastTone): {
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  role: 'alert' | 'status';
} {
  const role = getToastRole(tone);
  switch (tone) {
    case 'error':
      return {
        icon: AlertCircle,
        badgeClass: 'bg-red-50 text-red-600 border border-red-100',
        role,
      };
    case 'warning':
      return {
        icon: AlertTriangle,
        badgeClass: 'bg-amber-50 text-amber-600 border border-amber-100',
        role,
      };
    case 'welcome':
      return {
        icon: Sparkles,
        badgeClass: 'bg-[#00182D] text-[#00E879] border border-[#032542]',
        role,
      };
    case 'info':
      return {
        icon: Info,
        badgeClass: 'bg-[#EAF0F4] text-[#00182D] border border-slate-200',
        role,
      };
    case 'success':
    default:
      return {
        icon: CheckCircle2,
        badgeClass: 'bg-[#E8FBF2] text-[#047857] border border-[#00E879]/30',
        role,
      };
  }
}

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast, currentPath, currentUser } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const headerVisible = hasTopAppHeader(currentPath, Boolean(currentUser));

  // Position strictly at the TOP of the viewport:
  // - Mobile: below safe-area-inset-top AND below fixed/sticky 56px (h-14) header when present
  // - Desktop: top-right corner, cleanly below 64px (h-16) header when present
  const topPositionClass = headerVisible
    ? 'top-[calc(env(safe-area-inset-top,0px)+4rem)] md:top-[4.75rem]'
    : 'top-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:top-5';

  return (
    <section
      className={`fixed inset-x-0 md:left-auto md:right-5 ${topPositionClass} z-[70] flex flex-col gap-2 px-3 sm:px-4 md:px-0 w-full md:w-[380px] md:max-w-[calc(100vw-2.5rem)] pointer-events-none`}
      aria-live="polite"
      aria-relevant="additions text"
      aria-label="Application notifications"
      data-toast-region="top"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast: ToastMessage) => {
          const { icon: Icon, badgeClass, role } = getToastToneMeta(toast.tone);

          return (
            <motion.div
              key={toast.id}
              layout={!prefersReducedMotion}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.98 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: prefersReducedMotion ? 0.05 : 0.2, ease: [0.16, 1, 0.3, 1] }}
              role={role}
              className="pointer-events-auto w-full bg-white border border-slate-200/90 rounded-xl shadow-[0_12px_32px_-8px_rgba(0,24,45,0.18)] px-3.5 py-3 flex items-start gap-3 overflow-hidden"
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                aria-hidden="true"
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#00182D] leading-snug break-words">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed break-words">
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-slate-500 hover:text-[#00182D] hover:bg-slate-100 p-1.5 -m-1 rounded-lg transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </section>
  );
};
