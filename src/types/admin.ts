export const CHANNELS = ['EMAIL', 'IN_APP', 'PUSH'] as const;
export const SOURCES = ['IDENTITY_SERVICE', 'EDUHUB_SERVICE', 'GLOBAL'] as const;
export const EVENT_TYPES = [
  'OTP_LOGIN', 'PASSWORD_RESET', 'ACCOUNT_VERIFIED', 'WELCOME',
  'ACCOUNT_LOCKED', 'ORDER_CONFIRMED', 'GLOBAL',
] as const;
export const STATUSES = [
  'UNKNOWN', 'DRAFT', 'CANCELLED', 'PENDING',
  'PROCESSING', 'RETRYING', 'SENT', 'FAILED',
] as const;

export type Channel = typeof CHANNELS[number];
export type ServiceSource = typeof SOURCES[number];
export type EventType = typeof EVENT_TYPES[number];
export type NotificationStatus = typeof STATUSES[number];

export interface ApiResponse<T> {
  success: boolean;
  code: number;
  message: string;
  data: T;
}

export interface NotificationResponse {
  id: string;
  eventId: string;
  source: ServiceSource;
  eventType: EventType;
  recipientId: string | null;
  recipientContact: string | null;
  channel: Channel;
  status: NotificationStatus;
  payload: Record<string, unknown> | null;
  errorMessage: string | null;
  retryCount: number;
  maxRetries: number;
  scheduledAt: string | null;
  nextRetryTime: string | null;
  createdAt: string;
  sentAt: string | null;
  isRead: boolean | null;
  readAt: string | null;
}

export interface NotificationLog {
  id: string;
  oldStatus: NotificationStatus | null;
  newStatus: NotificationStatus;
  message: string | null;
  createdAt: string;
}

export interface NotificationStats {
  totalNotifications: number;
  byStatus: Record<NotificationStatus, number>;
  byChannel: Record<Channel, number>;
  bySource: Record<ServiceSource, number>;
}

export interface NotificationFilters {
  status?: NotificationStatus;
  channel?: Channel;
  source?: ServiceSource;
  recipientId?: string;
  eventId?: string;
  from?: string;
  to?: string;
}

export interface PageModel<T> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

export interface DeadLetterEventResponse {
  id: string;
  queueName: string;
  payload: string;
  errorReason: string;
  retryCount: number;
  resolved: boolean;
  createdAt: string;
}

export interface CreateNotificationRequest {
  eventId: string;
  source: ServiceSource;
  recipientId?: string;
  recipientContact: string;
  channel: Channel;
  eventType: EventType;
  payload: Record<string, unknown>;
}

export interface UpdateFailedNotificationRequest {
  payload?: Record<string, unknown>;
  errorMessage?: string;
}
