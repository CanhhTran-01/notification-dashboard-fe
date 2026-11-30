import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { CHANNELS, EVENT_TYPES, SOURCES } from '../../types/admin';
import type { Channel, CreateNotificationRequest, EventType, NotificationResponse, ServiceSource } from '../../types/admin';
import { EVENT_TYPE_LABELS, getErrorMessage, parseJsonObject } from '../../utils/admin';

const initialForm: CreateNotificationRequest = {
  eventId: '', source: 'EDUHUB_SERVICE', recipientId: '', recipientContact: '',
  channel: 'IN_APP', eventType: 'COURSE_REGISTRATION_OPEN', payload: {},
};

export function CreateDraftForm({ onCreated }: { onCreated: (item: NotificationResponse) => void }) {
  const [form, setForm] = useState<CreateNotificationRequest>(initialForm);
  const [payloadText, setPayloadText] = useState('{}');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateChannel = (channel: Channel) => setForm(previous => ({
    ...previous, channel,
    recipientContact: channel === 'IN_APP' ? previous.recipientId?.trim() || '' :
      channel === previous.channel ? previous.recipientContact : '',
  }));

  const updateRecipientId = (recipientId: string) => setForm(previous => ({
    ...previous, recipientId,
    ...(previous.channel === 'IN_APP' ? { recipientContact: recipientId } : {}),
  }));

  const formatPayload = () => {
    try { setPayloadText(JSON.stringify(parseJsonObject(payloadText), null, 2)); setError(''); }
    catch (cause) { setError(getErrorMessage(cause)); }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const recipientId = form.recipientId?.trim() || '';
    const recipientContact = form.channel === 'IN_APP' ? recipientId : form.recipientContact.trim();
    if (!form.eventId.trim() || !recipientContact) { setError('Điền Event ID và nơi nhận.'); return; }
    if (form.channel === 'IN_APP' && !recipientId) { setError('Kênh IN_APP cần Recipient ID.'); return; }
    let payload: Record<string, unknown>;
    try { payload = parseJsonObject(payloadText); }
    catch (cause) { setError(getErrorMessage(cause)); return; }

    setSaving(true); setError('');
    try {
      const created = await adminApi.createDraft({
        ...form,
        eventId: form.eventId.trim(),
        recipientContact,
        ...(recipientId ? { recipientId } : {}),
        payload,
      });
      setForm(initialForm); setPayloadText('{}');
      onCreated(created);
    } catch { /* API client reports the failure through the shared toast. */ }
    finally { setSaving(false); }
  };

  return <div className="draft-form-stack">
    <div className="draft-form-scroll"><div className="draft-form-content">
      <div className="context-strip context-strip-draft"><strong>Một draft · một người nhận · một kênh</strong><span>Draft chưa xuất hiện trên widget. Sau khi tạo, mở chi tiết để lên lịch. Trùng cặp Event ID + kênh sẽ bị BE từ chối.</span></div>
      <section className="panel form-panel">
        <form id="create-draft-form" className="draft-form" onSubmit={submit}>
        <div className="form-section"><h3>1. Sự kiện</h3><div className="form-grid">
          <label className="field"><span>Event ID *</span><input className="input mono" required value={form.eventId} onChange={event => setForm(previous => ({ ...previous, eventId: event.target.value }))} placeholder="vd. admin-course-123-user-123" /></label>
          <label className="field"><span>Event type *</span><select className="select" value={form.eventType} onChange={event => setForm(previous => ({ ...previous, eventType: event.target.value as EventType }))}>{EVENT_TYPES.map(type => <option key={type} value={type}>{type} · {EVENT_TYPE_LABELS[type]}</option>)}</select></label>
          <label className="field"><span>Source *</span><select className="select" value={form.source} onChange={event => setForm(previous => ({ ...previous, source: event.target.value as ServiceSource }))}>{SOURCES.map(source => <option key={source} value={source}>{source}</option>)}</select></label>
          <label className="field"><span>Kênh *</span><select className="select" value={form.channel} onChange={event => updateChannel(event.target.value as Channel)}>{CHANNELS.map(channel => <option key={channel} value={channel}>{channel}</option>)}</select></label>
        </div></div>
        <div className="form-section"><h3>2. Người nhận</h3><div className="form-grid">
          <label className="field"><span>Recipient ID {form.channel === 'IN_APP' ? '*' : ''}</span><input className="input mono" required={form.channel === 'IN_APP'} value={form.recipientId || ''} onChange={event => updateRecipientId(event.target.value)} placeholder="User ID" /></label>
          <label className="field"><span>Recipient contact *</span><input className="input mono" required value={form.recipientContact} readOnly={form.channel === 'IN_APP'} type={form.channel === 'EMAIL' ? 'email' : 'text'} onChange={event => setForm(previous => ({ ...previous, recipientContact: event.target.value }))} placeholder={form.channel === 'EMAIL' ? 'name@example.com' : form.channel === 'PUSH' ? 'Device token' : 'Tự lấy từ Recipient ID'} /></label>
        </div><p className="field-help">{form.channel === 'IN_APP' ? 'IN_APP dùng cùng user ID cho recipientId và recipientContact.' : form.channel === 'EMAIL' ? 'EMAIL dùng địa chỉ email làm contact. Chỉ WELCOME và OTP có sẵn template; event khác cần template active trên BE.' : 'PUSH dùng device token; kênh này hiện được BE mô phỏng.'}</p></div>
        <div className="form-section"><div className="field-heading"><h3>3. Payload JSON</h3><button type="button" className="text-link" onClick={formatPayload}>Định dạng JSON</button></div>
          <textarea className="textarea code-editor" aria-label="Payload JSON" rows={8} spellCheck={false} value={payloadText} onChange={event => { setPayloadText(event.target.value); setError(''); }} />
          <p className="field-help">Payload là object JSON. Nếu dùng action, chỉ lưu dữ liệu như <code>type</code> và <code>params</code>; ứng dụng nhúng tự xử lý điều hướng.</p>
          <details className="example-details"><summary>Xem ví dụ payload IN_APP</summary><pre>{JSON.stringify({ title: 'Khóa học mới', message: 'Bạn có thể xem khóa học Java', action: { type: 'OPEN_COURSE', params: { courseId: 'course-123' } } }, null, 2)}</pre></details>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        </form>
      </section>
    </div></div>
    <div className="form-actions"><button className="button button-primary" type="submit" form="create-draft-form" disabled={saving}>{saving ? 'Đang tạo…' : 'Tạo draft'}</button><span>Tạo thành công sẽ mở chi tiết để bạn kiểm tra và lên lịch.</span></div>
  </div>;
}
