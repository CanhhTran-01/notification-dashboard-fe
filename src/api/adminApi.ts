import type {
  ApiResponse,
  CreateNotificationRequest,
  DeadLetterEventResponse,
  NotificationFilters,
  NotificationLog,
  NotificationResponse,
  NotificationStats,
  PageModel,
  UpdateFailedNotificationRequest,
} from '../types/admin';
import { API_BASE_URL } from '../config';

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new ApiError('Không kết nối được BE. Kiểm tra URL proxy và trạng thái dịch vụ.');
  }

  if (response.status === 204) return undefined as T;

  let body: ApiResponse<T> | null = null;
  try {
    body = await response.json() as ApiResponse<T>;
  } catch {
    // A proxy or server error can return an empty or non-JSON body.
  }

  if (!response.ok || !body?.success) {
    const fallback = response.status === 502 || response.status === 503
      ? 'Không kết nối được BE qua proxy. Kiểm tra URL và trạng thái dịch vụ.'
      : response.status >= 500
      ? 'Dịch vụ đang gặp lỗi. Vui lòng thử lại.'
      : `Yêu cầu thất bại (HTTP ${response.status}).`;
    throw new ApiError(body?.message || fallback, response.status);
  }
  return body.data;
}

function query(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  return search.toString();
}

export const adminApi = {
  getNotifications: (filters: NotificationFilters, pageNumber = 0, pageSize = 10, signal?: AbortSignal) =>
    request<PageModel<NotificationResponse>>(
      `/notifications?${query({ ...filters, pageNumber, pageSize })}`,
      { signal },
    ),

  getNotification: (id: string, signal?: AbortSignal) =>
    request<NotificationResponse>(`/notifications/${encodeURIComponent(id)}`, { signal }),

  getNotificationLogs: (id: string, signal?: AbortSignal) =>
    request<NotificationLog[]>(`/notifications/${encodeURIComponent(id)}/logs`, { signal }),

  getStats: (filters: NotificationFilters, signal?: AbortSignal) =>
    request<NotificationStats>(`/notifications/stats?${query({ ...filters })}`, { signal }),

  getFailedNotifications: (pageNumber = 0, pageSize = 10, signal?: AbortSignal) =>
    request<PageModel<NotificationResponse>>(
      `/notifications/failed?${query({ pageNumber, pageSize })}`,
      { signal },
    ),

  getDeadLetterEvents: (params: {
    resolved?: boolean;
    queueName?: string;
    pageNumber?: number;
    pageSize?: number;
  }, signal?: AbortSignal) =>
    request<PageModel<DeadLetterEventResponse>>(
      `/dead-letter-events?${query({ ...params })}`,
      { signal },
    ),

  createDraft: (body: CreateNotificationRequest) =>
    request<NotificationResponse>('/notifications', {
      method: 'POST', body: JSON.stringify(body),
    }),

  schedule: (id: string, scheduledAt: string) =>
    request<NotificationResponse>(`/notifications/${encodeURIComponent(id)}/schedule`, {
      method: 'POST', body: JSON.stringify({ scheduledAt }),
    }),

  updateFailed: (id: string, body: UpdateFailedNotificationRequest) =>
    request<NotificationResponse>(`/notifications/${encodeURIComponent(id)}`, {
      method: 'PUT', body: JSON.stringify(body),
    }),

  retry: (id: string) =>
    request<void>(`/notifications/${encodeURIComponent(id)}/retry`, { method: 'POST' }),

  replay: (id: string, queueName: string) =>
    request<void>(
      `/dead-letter-events/${encodeURIComponent(id)}/replay?${query({ queueName })}`,
      { method: 'POST' },
    ),
};
