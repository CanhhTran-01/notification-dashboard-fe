import { useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import type { DeadLetterEventResponse } from '../../types/admin';

export function DeadLetterEventsTable() {
  const [data, setData] = useState<DeadLetterEventResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [resolved, setResolved] = useState<boolean | undefined>(undefined);
  const [queueName, setQueueName] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async (p = 0) => {
    setLoading(true);
    try {
      const res = await adminApi.getDeadLetterEvents({
        resolved,
        queueName: queueName || undefined,
        pageNumber: p,
        pageSize: 10,
      });

      setData(res?.content ?? []);
      setTotalPages(res?.totalPages ?? 0);
      setPage(typeof res?.number === 'number' ? res.number : p);
    } catch (e) {
      console.error(e);
      alert('Failed to load dead letter events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(0);
  }, [resolved]);

  const handleReplay = async (id: string, qn: string) => {
    if (!confirm(`Replay event from queue "${qn}"?`)) return;
    try {
      await adminApi.replay(id, qn);
      alert('Replay triggered');
      load(page);
    } catch (e) {
      alert(String(e));
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">Dead Letter Events</h2>
          <button
            onClick={() => load(page)}
            className="text-sm px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg"
          >
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={resolved === undefined ? '' : String(resolved)}
            onChange={(e) =>
              setResolved(e.target.value === '' ? undefined : e.target.value === 'true')
            }
            className="border rounded-lg px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
          </select>

          <input
            placeholder="Queue name filter"
            value={queueName}
            onChange={(e) => setQueueName(e.target.value)}
            className="border rounded-lg px-3 py-1.5 text-sm w-48"
          />

          <button
            onClick={() => load(0)}
            className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-sm"
          >
            Apply
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-500">Loading…</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Queue</th>
                <th className="px-4 py-3">Error</th>
                <th className="px-4 py-3">Retries</th>
                <th className="px-4 py-3">Resolved</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">{e.id.slice(0, 8)}…</td>
                  <td className="px-4 py-3">{e.queueName}</td>
                  <td className="px-4 py-3 max-w-xs truncate text-red-600" title={e.errorReason}>
                    {e.errorReason}
                  </td>
                  <td className="px-4 py-3">{e.retryCount}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${
                        e.resolved
                          ? 'bg-green-50 text-green-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {e.resolved ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {new Date(e.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    {!e.resolved && (
                      <button
                        onClick={() => handleReplay(e.id, e.queueName)}
                        className="text-green-600 hover:underline text-xs"
                      >
                        Replay
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    No dead-letter events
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
    </div>
  );
}