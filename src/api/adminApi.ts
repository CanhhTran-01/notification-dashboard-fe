import type {
  ApiResponse,
  CreateNotificationRequest,
  DeadLetterEventResponse,
  NotificationResponse,
  Page,
  ScheduleNotificationRequest,
  UpdateFailedNotificationRequest,
} from '../types/admin';

const BASE = '/api/v1/admin'; // proxy this in vite.config.ts to your Spring Boot

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (res.status === 204) return undefined as T;
  const json: ApiResponse<T> = await res.json();
  if (!json.success) throw new Error(json.message || 'Request failed');
  return json.data;
}

export const adminApi = {
  getFailedNotifications: (pageNumber = 0, pageSize = 10) =>
    request<Page<NotificationResponse>>(
      `${BASE}/notifications/failed?pageNumber=${pageNumber}&pageSize=${pageSize}`
    ),

  getDeadLetterEvents: (params: {
    resolved?: boolean;
    queueName?: string;
    pageNumber?: number;
    pageSize?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.resolved !== undefined) q.set('resolved', String(params.resolved));
    if (params.queueName) q.set('queueName', params.queueName);
    q.set('pageNumber', String(params.pageNumber ?? 0));
    q.set('pageSize', String(params.pageSize ?? 10));
    return request<Page<DeadLetterEventResponse>>(`${BASE}/dead-letter-events?${q}`);
  },

  createDraft: (body: CreateNotificationRequest) =>
    request<NotificationResponse>(`${BASE}/notifications`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  schedule: (id: string, body: ScheduleNotificationRequest) =>
    request<NotificationResponse>(`${BASE}/notifications/${id}/schedule`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateFailed: (id: string, body: UpdateFailedNotificationRequest) =>
    request<NotificationResponse>(`${BASE}/notifications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  retry: (id: string) =>
    request<void>(`${BASE}/notifications/${id}/retry`, { method: 'POST' }),

  replay: (id: string, queueName: string) =>
    request<void>(
      `${BASE}/dead-letter-events/${id}/replay?queueName=${encodeURIComponent(queueName)}`,
      { method: 'POST' }
    ),
};