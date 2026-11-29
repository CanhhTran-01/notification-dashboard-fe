import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { useDialogKeyboard } from '../../hooks/useDialogKeyboard';
import type { NotificationResponse } from '../../types/admin';
import { getErrorMessage, toLocalDateTime } from '../../utils/admin';

export function ScheduleModal({ item, onClose, onSuccess }: {
  item: NotificationResponse;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [scheduledAt, setScheduledAt] = useState(item.scheduledAt?.slice(0, 16) ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useDialogKeyboard<HTMLFormElement>(onClose);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scheduledAt) { setError('Chọn thời điểm gửi.'); return; }
    if (new Date(scheduledAt).getTime() < Date.now()) {
      setError('Thời điểm gửi phải từ hiện tại trở đi.'); return;
    }
    setSaving(true); setError('');
    try {
      await adminApi.schedule(item.id, toLocalDateTime(scheduledAt));
      onSuccess();
    } catch (cause) { setError(getErrorMessage(cause)); }
    finally { setSaving(false); }
  };

  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="modal" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="schedule-title" onSubmit={submit}>
      <span className="eyebrow">Lịch gửi</span><h2 id="schedule-title">{item.status === 'PENDING' ? 'Đổi lịch thông báo' : 'Lên lịch thông báo'}</h2>
      <p className="muted">Chuyển bản ghi sang PENDING để scheduler xử lý từ thời điểm đã chọn.</p>
      <div className="info-box mono">{item.id}</div>
      <label className="field"><span>Thời điểm gửi *</span>
        <input className="input" type="datetime-local" required autoFocus value={scheduledAt} onChange={event => { setScheduledAt(event.target.value); setError(''); }} />
      </label>
      <p className="field-help">Dùng giờ địa phương đã thống nhất với BE. BE quyết định thời điểm hợp lệ; scheduler mặc định quét mỗi 10 giây.</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Hủy</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu lịch'}</button></div>
    </form>
  </div>;
}
