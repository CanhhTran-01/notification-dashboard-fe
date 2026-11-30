import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { ApiError } from '../../api/errors';
import { useDialogKeyboard } from '../../hooks/useDialogKeyboard';
import type { NotificationResponse } from '../../types/admin';
import { getErrorMessage, parseJsonObject } from '../../utils/admin';

export function UpdateFailedModal({ item, onClose, onSuccess, onStale }: {
  item: NotificationResponse;
  onClose: () => void;
  onSuccess: () => void;
  onStale: () => void;
}) {
  const [payload, setPayload] = useState(JSON.stringify(item.payload ?? {}, null, 2));
  const [errorMessage, setErrorMessage] = useState(item.errorMessage ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useDialogKeyboard<HTMLFormElement>(onClose);

  const format = () => {
    try { setPayload(JSON.stringify(parseJsonObject(payload), null, 2)); setError(''); }
    catch (cause) { setError(getErrorMessage(cause)); }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    let parsed: Record<string, unknown>;
    try { parsed = parseJsonObject(payload); }
    catch (cause) { setError(getErrorMessage(cause)); return; }
    setSaving(true); setError('');
    try {
      await adminApi.updateFailed(item.id, { payload: parsed, errorMessage });
      onSuccess();
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 2002) onStale();
    }
    finally { setSaving(false); }
  };

  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="modal modal-wide" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="edit-title" onSubmit={submit}>
      <span className="eyebrow">Thông báo FAILED</span><h2 id="edit-title">Sửa nội dung trước khi retry</h2>
      <p className="muted">Payload mới thay toàn bộ payload cũ. Lưu nội dung không tự gửi lại thông báo.</p>
      <div className="info-box"><span className="mono">{item.id}</span><small>Nơi nhận hiện tại: {item.recipientContact || '—'} · API này không đổi nơi nhận.</small></div>
      <label className="field"><span>Thông điệp lỗi</span>
        <input className="input" autoFocus value={errorMessage} onChange={event => setErrorMessage(event.target.value)} />
      </label>
      <div className="field-heading"><label htmlFor="failed-payload">Payload JSON *</label><button type="button" className="text-link" onClick={format}>Định dạng JSON</button></div>
      <textarea id="failed-payload" className="textarea code-editor" rows={11} spellCheck={false} value={payload} onChange={event => { setPayload(event.target.value); setError(''); }} />
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Hủy</button><button className="button button-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu nội dung'}</button></div>
    </form>
  </div>;
}
