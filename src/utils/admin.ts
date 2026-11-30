import type { EventType, NotificationFilters } from '../types/admin';

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  GLOBAL: 'Chung',
  WELCOME: 'Chào mừng',
  EMAIL_VERIFICATION: 'Xác minh email',
  PASSWORD_RESET: 'Đặt lại mật khẩu',
  PASSWORD_CHANGED: 'Đổi mật khẩu',
  ACCOUNT_LOCKED: 'Khóa tài khoản',
  ACCOUNT_UNLOCKED: 'Mở khóa tài khoản',
  NEW_DEVICE_LOGIN: 'Đăng nhập thiết bị mới',
  OTP: 'Mã OTP',
  ACCOUNT_DELETED: 'Xóa tài khoản',
  SYSTEM_ANNOUNCEMENT: 'Thông báo hệ thống',
  MAINTENANCE_NOTICE: 'Bảo trì',
  ADMISSION_UPDATE: 'Cập nhật tuyển sinh',
  COURSE_REGISTRATION_OPEN: 'Mở đăng ký khóa học',
  EXAM_SCORE_UPDATED: 'Cập nhật điểm thi',
  ACADEMIC_WARNING: 'Cảnh báo học tập',
};

export type FilterDraft = {
  status: string;
  channel: string;
  source: string;
  recipientId: string;
  eventId: string;
  from: string;
  to: string;
};

export const emptyFilterDraft: FilterDraft = {
  status: '', channel: '', source: '', recipientId: '', eventId: '', from: '', to: '',
};

export function toLocalDateTime(value: string) {
  return value.length === 16 ? `${value}:00` : value;
}

export function validateDateRange(draft: FilterDraft) {
  if (draft.from && draft.to && draft.from >= draft.to) {
    return 'Thời gian bắt đầu phải sớm hơn thời gian kết thúc.';
  }
  return '';
}

export function toNotificationFilters(draft: FilterDraft): NotificationFilters {
  return {
    ...(draft.status ? { status: draft.status as NotificationFilters['status'] } : {}),
    ...(draft.channel ? { channel: draft.channel as NotificationFilters['channel'] } : {}),
    ...(draft.source ? { source: draft.source as NotificationFilters['source'] } : {}),
    ...(draft.recipientId.trim() ? { recipientId: draft.recipientId.trim() } : {}),
    ...(draft.eventId.trim() ? { eventId: draft.eventId.trim() } : {}),
    ...(draft.from ? { from: toLocalDateTime(draft.from) } : {}),
    ...(draft.to ? { to: toLocalDateTime(draft.to) } : {}),
  };
}

// BE uses ISO LocalDateTime without a timezone. Keep its wall-clock value as sent.
export function formatDateTime(value: string | null | undefined) {
  return value ? value.replace('T', ' ').slice(0, 19) : '—';
}

export function formatNumber(value: number | undefined) {
  return (value ?? 0).toLocaleString('vi-VN');
}

// Give the skeleton enough time to register visually when the API responds at once.
export function minimumLoadingDelay() {
  return new Promise<void>(resolve => setTimeout(resolve, 420));
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

export function parseJsonObject(value: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error('Payload phải là JSON hợp lệ.');
  }
  if (parsed === null || Array.isArray(parsed) || typeof parsed !== 'object') {
    throw new Error('Payload phải là một object JSON.');
  }
  return parsed as Record<string, unknown>;
}
