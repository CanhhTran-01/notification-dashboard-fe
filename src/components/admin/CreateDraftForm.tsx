import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import type { Channel, CreateNotificationRequest, EventType, ServiceSource } from '../../types/admin';

const CHANNELS: Channel[] = ['EMAIL', 'SMS', 'PUSH', 'IN_APP'];
const EVENT_TYPES: EventType[] = [
  'OTP_LOGIN', 'PASSWORD_RESET', 'ACCOUNT_VERIFIED', 'WELCOME',
  'ACCOUNT_LOCKED', 'ORDER_CONFIRMED', 'GLOBAL',
];
const SOURCES: ServiceSource[] = [
  'IDENTITY_SERVICE', 'ECOMMERCE_SERVICE', 'CHAT_SERVICE',
  'SOCIAL_MEDIA_SERVICE', 'NOTIFICATION_SERVICE', 'GLOBAL',
];

export function CreateDraftForm({ onCreated }: { onCreated?: () => void }) {
  const [form, setForm] = useState<CreateNotificationRequest>({
    eventId: '',
    source: 'NOTIFICATION_SERVICE',
    recipientContact: '',
    channel: 'EMAIL',
    eventType: 'GLOBAL',
    payload: {},
  });
  const [payloadStr, setPayloadStr] = useState('{}');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = JSON.parse(payloadStr || '{}');
      await adminApi.createDraft({ ...form, payload });
      alert('Draft created successfully');
      onCreated?.();
      // reset minimal fields
      setForm((f) => ({ ...f, eventId: '', recipientContact: '' }));
      setPayloadStr('{}');
    } catch (err) {
      alert(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Create Draft Notification</h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Event ID *</label>
          <input
            required
            value={form.eventId}
            onChange={(e) => setForm({ ...form, eventId: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Contact *</label>
          <input
            required
            value={form.recipientContact}
            onChange={(e) => setForm({ ...form, recipientContact: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="email / phone / device token"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Recipient ID</label>
          <input
            value={form.recipientId || ''}
            onChange={(e) => setForm({ ...form, recipientId: e.target.value || undefined })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Channel *</label>
          <select
            value={form.channel}
            onChange={(e) => setForm({ ...form, channel: e.target.value as Channel })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            {CHANNELS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Event Type *</label>
          <select
            value={form.eventType}
            onChange={(e) => setForm({ ...form, eventType: e.target.value as EventType })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Source *</label>
          <select
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value as ServiceSource })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            {SOURCES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Payload (JSON)</label>
          <textarea
            value={payloadStr}
            onChange={(e) => setPayloadStr(e.target.value)}
            rows={4}
            className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Creating…' : 'Create Draft'}
          </button>
        </div>
      </form>
    </div>
  );
}