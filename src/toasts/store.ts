import type { ApiError } from '../api/errors';
import { explainApiError } from '../api/errors';

export interface AppToast {
  id: number;
  kind: 'error' | 'success';
  title: string;
  message: string;
  duration: number | null;
}

let toasts: AppToast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const recentErrors = new Map<string, number>();

export const getToasts = () => toasts;
export const subscribeToasts = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

function emit() { listeners.forEach(listener => listener()); }

function addToast(toast: Omit<AppToast, 'id'>) {
  toasts = [...toasts.slice(-2), { ...toast, id: ++nextId }];
  emit();
}

export function dismissToast(id: number) {
  toasts = toasts.filter(item => item.id !== id);
  emit();
}

export function reportApiError(error: ApiError) {
  const now = Date.now();
  for (const [key, time] of recentErrors) if (now - time >= 5000) recentErrors.delete(key);
  const fingerprint = [error.operation, error.httpStatus, error.code, error.message].join('|');
  if (recentErrors.has(fingerprint)) return;
  recentErrors.set(fingerprint, now);
  const message = explainApiError(error);
  addToast({
    kind: 'error', title: error.operation, message,
    duration: message.length > 210 ? null : 9000,
  });
}

export function reportSuccess(message: string) {
  addToast({ kind: 'success', title: 'Thao tác thành công', message, duration: 6000 });
}
