export type ToastTone = 'success' | 'error' | 'warning' | 'welcome' | 'info';

export interface ToastOptions {
  persistent?: boolean;
  durationMs?: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  persistent?: boolean;
  createdAt: number;
}

export const TOAST_DURATIONS_MS: Record<ToastTone, number> = {
  success: 3500,
  error: 5500,
  warning: 5000,
  welcome: 4500,
  info: 4000,
};

export const MAX_VISIBLE_TOASTS = 3;

const STANDALONE_NO_HEADER_PATHS = new Set([
  '/login',
  '/register',
  '/register/seeker',
  '/register/employer',
  '/forgot-password',
  '/reset-password',
]);

export function hasTopAppHeader(pathname: string, hasAuthenticatedUser: boolean): boolean {
  const clean = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  if (STANDALONE_NO_HEADER_PATHS.has(clean)) return false;
  if (!hasAuthenticatedUser && clean === '/') return false;
  return true;
}

export function getToastRole(tone: ToastTone): 'alert' | 'status' {
  return tone === 'error' || tone === 'warning' ? 'alert' : 'status';
}
