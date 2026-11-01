import { useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import type { NotificationResponse } from '../../types/admin';
import { UpdateFailedModal } from './UpdateFailedModal';
import { ScheduleModal } from './ScheduleModal';

export function FailedNotificationsTable() {
  const [data, setData] = useState<NotificationResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [editItem, setEditItem] = useState<NotificationResponse | null>(null);
  const [scheduleItem, setScheduleItem] = useState<NotificationResponse | null>(null);

  const load = async (p = 0) => {
    setLoading(true);
    try {
      const res = await adminApi.getFailedNotifications(p, 10);

      setData(res?.content ?? []);
      setTotalPages(res?.totalPages ?? 0);
      setPage(typeof res?.number === 'number' ? res.number : p);
    } catch (e) {
      console.error(e);
      alert('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(0);
  }, []);

  const handleRetry = async (id: string) => {
    if (!confirm('Retry this notification?')) return;
    try {
      await adminApi.retry(id);
      alert('Retry triggered');
      load(page);
    } catch (e) {
      alert(String(e));
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-800">Failed Notifications</h2>
        <button
          onClick={() => load(page)}
          className="text-sm px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-500">Loading…</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Retries</th>
                <th className="px-4 py-3">Error</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((n) => (
                <tr key={n.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">{n.id.slice(0, 8)}…</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs">
                      {n.channel}
                    </span>
                  </td>
                  <td className="px-4 py-3">{n.recipientContact}</td>
                  <td className="px-4 py-3">{n.eventType}</td>
                  <td className="px-4 py-3">{n.retryCount ?? 0}</td>
                  <td className="px-4 py-3 max-w-xs truncate text-red-600" title={n.errorMessage}>
                    {n.errorMessage || '—'}
                  </td>
                  <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => setEditItem(n)}
                      className="text-indigo-600 hover:underline text-xs"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setScheduleItem(n)}
                      className="text-amber-600 hover:underline text-xs"
                    >
                      Schedule
                    </button>
                    <button
                      onClick={() => handleRetry(n.id)}
                      className="text-green-600 hover:underline text-xs"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    No failed notifications
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination - đã sửa NaN */}
      <div className="px-6 py-3 border-t flex justify-between items-center text-sm">
        <span>
          Page {Number.isFinite(page) ? page + 1 : 1} of {totalPages > 0 ? totalPages : 1}
        </span>
        <div className="space-x-2">
          <button
            disabled={page <= 0}
            onClick={() => load(page - 1)}
            className="px-3 py-1 border rounded disabled:opacity-40"
          >
            Prev
          </button>
          <button
            disabled={page + 1 >= totalPages}
            onClick={() => load(page + 1)}
            className="px-3 py-1 border rounded disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {editItem && (
        <UpdateFailedModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onSuccess={() => {
            setEditItem(null);
            load(page);
          }}
        />
      )}
      {scheduleItem && (
        <ScheduleModal
          item={scheduleItem}
          onClose={() => setScheduleItem(null)}
          onSuccess={() => {
            setScheduleItem(null);
            load(page);
          }}
        />
      )}
    </div>
  );
}