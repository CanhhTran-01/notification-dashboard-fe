export type Channel = 'EMAIL' | 'SMS' | 'PUSH' | 'IN_APP';
export type EventType =
  | 'OTP_LOGIN' | 'PASSWORD_RESET' | 'ACCOUNT_VERIFIED'
  | 'WELCOME' | 'ACCOUNT_LOCKED' | 'ORDER_CONFIRMED' | 'GLOBAL';
export type ServiceSource =
  | 'IDENTITY_SERVICE' | 'ECOMMERCE_SERVICE' | 'CHAT_SERVICE'
  | 'SOCIAL_MEDIA_SERVICE' | 'NOTIFICATION_SERVICE' | 'GLOBAL';
export type NotificationStatus =
  | 'UNKNOWN' | 'DRAFT' | 'CANCELLED' | 'PENDING' | 'PROCESSING'
  | 'RETRYING' | 'SENT' | 'FAILED';

export interface ApiResponse<T> {
  success: boolean;
  code: number;
  message: string;
  data: T;
}

export interface NotificationResponse {
  id: string;
  eventType: EventType;
  isRead?: boolean;
  payload?: Record<string, unknown>;
  sentAt?: string;
  createdAt?: string;
  recipientId?: string;
  recipientContact?: string;
  channel?: Channel;
  status?: NotificationStatus;
  errorMessage?: string;
  retryCount?: number;
  scheduledAt?: string;
  nextRetryTime?: string;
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
  payload?: Record<string, unknown>;
}

export interface ScheduleNotificationRequest {
  scheduledAt: string; // ISO LocalDateTime
}

export interface UpdateFailedNotificationRequest {
  recipientContact?: string;
  payload?: Record<string, unknown>;
  errorMessage?: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number; // current page
  size: number;
}