import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import type { NotificationResponse } from '../../types/admin';

export function ScheduleModal({
  item,
  onClose,
  onSuccess,
}: {
  item: NotificationResponse;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [scheduledAt, setScheduledAt] = useState(
    item.scheduledAt ? item.scheduledAt.slice(0, 16) : ''
  );
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!scheduledAt) return;
    setLoading(true);
    try {
      // Convert to ISO-ish LocalDateTime expected by backend
      const iso = scheduledAt.length === 16 ? `${scheduledAt}:00` : scheduledAt;
      await adminApi.schedule(item.id, { scheduledAt: iso });
      onSuccess();
    } catch (e) {
      alert(String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-semibold mb-4">Schedule Notification</h3>
        <p className="text-sm text-gray-500 mb-3 font-mono">{item.id}</p>
        <label className="block text-sm font-medium mb-1">Scheduled At</label>
        <input
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 mb-4"
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 border rounded-lg text-sm">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading || !scheduledAt}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
}