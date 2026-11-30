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
import { ApiError, cleanBackendMessage, fallbackMessage, isAbortError } from './errors';
import { reportApiError } from '../toasts/store';

export { ApiError } from './errors';

function isEnvelope(value: unknown): value is ApiResponse<unknown> {
  return value !== null && typeof value === 'object' && 'success' in value
    && typeof value.success === 'boolean' && 'data' in value;
}

async function request<T>(path: string, operation: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const isWrite = options.method !== undefined && options.method.toUpperCase() !== 'GET';
  let timedOut = false;
  const onAbort = () => controller.abort();
  options.signal?.addEventListener('abort', onAbort, { once: true });
  if (options.signal?.aborted) controller.abort();
  const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 30000);
  let response: Response;
  let rawBody: string;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
    if (response.status === 204) return undefined as T;
    rawBody = await response.text();
  } catch (error) {
    if (options.signal?.aborted && isAbortError(error)) throw error;
    if (options.signal?.aborted) throw new DOMException('Request cancelled', 'AbortError');
    const failure = new ApiError(operation, fallbackMessage(null, operation, timedOut, isWrite), null, null);
    reportApiError(failure);
    throw failure;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', onAbort);
  }

  let parsed: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (rawBody && (contentType.includes('json') || rawBody.trimStart().startsWith('{'))) {
    try { parsed = JSON.parse(rawBody) as unknown; }
    catch { /* Proxy and server errors may return malformed bodies. */ }
  }
  const body = isEnvelope(parsed) ? parsed : null;
  if (response.ok && body?.success) return body.data as T;

  const code = body?.success === false && typeof body.code === 'number' ? body.code : null;
  const message = body?.success === false ? cleanBackendMessage(body.message) : null;
  const fallback = response.ok
    ? 'Phản hồi từ BE không đúng định dạng hoặc báo thao tác thất bại. Tải lại dữ liệu rồi thử lại.'
    : fallbackMessage(response.status, operation);
  const failure = new ApiError(operation, message ?? fallback, response.status, code);
  if (options.signal?.aborted) throw new DOMException('Request cancelled', 'AbortError');
  reportApiError(failure);
  throw failure;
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
      `/notifications?${query({ ...filters, pageNumber, pageSize })}`, 'Không thể tải danh sách thông báo',
      { signal },
    ),

  getNotification: (id: string, signal?: AbortSignal) =>
    request<NotificationResponse>(`/notifications/${encodeURIComponent(id)}`, 'Không thể tải chi tiết thông báo', { signal }),

  getNotificationLogs: (id: string, signal?: AbortSignal) =>
    request<NotificationLog[]>(`/notifications/${encodeURIComponent(id)}/logs`, 'Không thể tải audit log', { signal }),

  getStats: (filters: NotificationFilters, signal?: AbortSignal) =>
    request<NotificationStats>(`/notifications/stats?${query({ ...filters })}`, 'Không thể tải thống kê', { signal }),

  getFailedNotifications: (pageNumber = 0, pageSize = 10, signal?: AbortSignal) =>
    request<PageModel<NotificationResponse>>(
      `/notifications/failed?${query({ pageNumber, pageSize })}`, 'Không thể tải thông báo FAILED',
      { signal },
    ),

  getDeadLetterEvents: (params: {
    resolved?: boolean;
    queueName?: string;
    pageNumber?: number;
    pageSize?: number;
  }, signal?: AbortSignal) =>
    request<PageModel<DeadLetterEventResponse>>(
      `/dead-letter-events?${query({ ...params })}`, 'Không thể tải danh sách dead-letter',
      { signal },
    ),

  createDraft: (body: CreateNotificationRequest) =>
    request<NotificationResponse>('/notifications', 'Không thể tạo bản nháp', {
      method: 'POST', body: JSON.stringify(body),
    }),

  schedule: (id: string, scheduledAt: string) =>
    request<NotificationResponse>(`/notifications/${encodeURIComponent(id)}/schedule`, 'Không thể lưu lịch gửi', {
      method: 'POST', body: JSON.stringify({ scheduledAt }),
    }),

  updateFailed: (id: string, body: UpdateFailedNotificationRequest) =>
    request<NotificationResponse>(`/notifications/${encodeURIComponent(id)}`, 'Không thể sửa thông báo FAILED', {
      method: 'PUT', body: JSON.stringify(body),
    }),

  retry: (id: string) =>
    request<void>(`/notifications/${encodeURIComponent(id)}/retry`, 'Không thể retry thông báo', { method: 'POST' }),

  replay: (id: string, queueName: string) =>
    request<void>(
      `/dead-letter-events/${encodeURIComponent(id)}/replay?${query({ queueName })}`,
      'Không thể replay dead-letter event',
      { method: 'POST' },
    ),
};
