import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import type { NotificationResponse, UpdateFailedNotificationRequest } from '../../types/admin';

export function UpdateFailedModal({
  item,
  onClose,
  onSuccess,
}: {
  item: NotificationResponse;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [contact, setContact] = useState(item.recipientContact || '');
  const [errorMessage, setErrorMessage] = useState(item.errorMessage || '');
  const [payloadStr, setPayloadStr] = useState(
    item.payload ? JSON.stringify(item.payload, null, 2) : '{}'
  );
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const body: UpdateFailedNotificationRequest = {
        recipientContact: contact || undefined,
        errorMessage: errorMessage || undefined,
        payload: JSON.parse(payloadStr || '{}'),
      };
      await adminApi.updateFailed(item.id, body);
      onSuccess();
    } catch (e) {
      alert(String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
        <h3 className="text-lg font-semibold mb-4">Update Failed Notification</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Recipient Contact</label>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Error Message</label>
            <input
              value={errorMessage}
              onChange={(e) => setErrorMessage(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Payload (JSON)</label>
            <textarea
              value={payloadStr}
              onChange={(e) => setPayloadStr(e.target.value)}
              rows={5}
              className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="px-4 py-2 border rounded-lg text-sm">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Update'}
          </button>
        </div>
      </div>
    </div>
  );
}