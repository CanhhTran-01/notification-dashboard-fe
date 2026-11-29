import { useId, useState } from 'react';
import { CHANNELS, SOURCES, STATUSES } from '../../types/admin';
import { emptyFilterDraft, toNotificationFilters, validateDateRange } from '../../utils/admin';
import type { FilterDraft } from '../../utils/admin';
import type { NotificationFilters } from '../../types/admin';

export function NotificationFilterBar({ onApply, hideStatus = false }: {
  onApply: (filters: NotificationFilters) => void;
  hideStatus?: boolean;
}) {
  const [draft, setDraft] = useState<FilterDraft>(emptyFilterDraft);
  const [error, setError] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const advancedId = useId();
  const advancedActive = Boolean(draft.recipientId || draft.eventId || draft.from || draft.to);
  const set = (key: keyof FilterDraft, value: string) => {
    setDraft(previous => ({ ...previous, [key]: value }));
    setError('');
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const dateError = validateDateRange(draft);
    if (dateError) { setError(dateError); return; }
    onApply(toNotificationFilters(draft));
  };

  return (
    <form className="filter-panel" onSubmit={submit}>
      <div className="filter-grid filter-grid-primary">
        {!hideStatus && <label className="field"><span>Trạng thái</span>
          <select className="select" value={draft.status} onChange={event => set('status', event.target.value)}>
            <option value="">Tất cả</option>
            {STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>}
        <label className="field"><span>Kênh</span>
          <select className="select" value={draft.channel} onChange={event => set('channel', event.target.value)}>
            <option value="">Tất cả</option>
            {CHANNELS.map(channel => <option key={channel} value={channel}>{channel}</option>)}
          </select>
        </label>
        <label className="field"><span>Source</span>
          <select className="select" value={draft.source} onChange={event => set('source', event.target.value)}>
            <option value="">Tất cả</option>
            {SOURCES.map(source => <option key={source} value={source}>{source}</option>)}
          </select>
        </label>
      </div>
      <div className={`advanced-filters${advancedOpen ? ' is-open' : ''}`}>
        <button type="button" className="advanced-filters-toggle" aria-expanded={advancedOpen} aria-controls={advancedId} onClick={() => setAdvancedOpen(open => !open)}>Bộ lọc nâng cao{advancedActive && <span className="filter-active-indicator">Đang dùng</span>}</button>
        <div id={advancedId} className="advanced-filters-content" aria-hidden={!advancedOpen} inert={!advancedOpen}>
          <div className="advanced-filters-inner"><div className="filter-grid filter-grid-advanced">
            <label className="field"><span>Recipient ID</span>
              <input className="input" value={draft.recipientId} onChange={event => set('recipientId', event.target.value)} placeholder="Khớp chính xác" />
            </label>
            <label className="field"><span>Event ID</span>
              <input className="input" value={draft.eventId} onChange={event => set('eventId', event.target.value)} placeholder="Khớp chính xác" />
            </label>
            <label className="field"><span>Tạo từ</span>
              <input className="input" type="datetime-local" value={draft.from} onChange={event => set('from', event.target.value)} />
            </label>
            <label className="field"><span>Trước</span>
              <input className="input" type="datetime-local" value={draft.to} onChange={event => set('to', event.target.value)} />
            </label>
          </div>
          <p className="filter-hint">Khoảng thời gian: từ ≤ thời điểm tạo &lt; trước. Giờ theo BE.</p></div>
        </div>
      </div>
      <div className="filter-footer">
        <div className="filter-actions">
          <button type="button" className="button button-quiet" onClick={() => {
            setDraft(emptyFilterDraft); setError(''); onApply({});
          }}>Xóa lọc</button>
          <button className="button button-primary" type="submit">Áp dụng</button>
        </div>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  );
}
