import { useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { ApiError } from '../../api/errors';
import { useDialogKeyboard } from '../../hooks/useDialogKeyboard';
import type { NotificationLog, NotificationResponse } from '../../types/admin';
import { formatDateTime, minimumLoadingDelay } from '../../utils/admin';
import { ChannelBadge, DetailModal, EmptyState, ErrorNotice, StatusBadge } from './AdminUi';
import { DetailSkeleton } from './Skeletons';
import { ScheduleModal } from './ScheduleModal';
import { UpdateFailedModal } from './UpdateFailedModal';

type Action = 'schedule' | 'edit' | 'retry' | null;

export function NotificationDetailModal({ id, revision, onClose, onMutated }: {
  id: string;
  revision: number;
  onClose: () => void;
  onMutated: (message: string) => void;
}) {
  const [item, setItem] = useState<NotificationResponse | null>(null);
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [logsError, setLogsError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [action, setAction] = useState<Action>(null);
  const [acting, setActing] = useState(false);
  const retryDialogRef = useDialogKeyboard<HTMLDivElement>(() => setAction(null), action === 'retry');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError(false); setLogsError(false);
      const [detailResult] = await Promise.allSettled([
        adminApi.getNotification(id, controller.signal), minimumLoadingDelay(),
      ]);
      if (controller.signal.aborted) return;
      if (detailResult.status === 'rejected') { setError(true); setLoading(false); return; }
      setItem(detailResult.value);
      try {
        const nextLogs = await adminApi.getNotificationLogs(id, controller.signal);
        if (!controller.signal.aborted) setLogs(nextLogs);
      } catch {
        if (!controller.signal.aborted) setLogsError(true);
      }
      if (!controller.signal.aborted) setLoading(false);
    }
    void load();
    return () => controller.abort();
  }, [id, revision, refresh]);

  const retry = async () => {
    setActing(true);
    try {
      await adminApi.retry(id);
      setAction(null);
      onMutated('Đã đưa thông báo về PENDING. Scheduler sẽ xử lý lại; đây chưa phải xác nhận gửi thành công.');
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 2002) { setAction(null); setRefresh(value => value + 1); }
    }
    finally { setActing(false); }
  };

  return <>
    <DetailModal eyebrow="Chi tiết notification" title="Thông báo" onClose={onClose} suspended={action !== null}>
      {loading && !item ? <DetailSkeleton /> : <>
        {error && <ErrorNotice onRetry={() => setRefresh(value => value + 1)} />}
        {item && <div className="detail-stack">
        <div className="detail-heading"><div className="mono detail-id">{item.id}</div><div className="badge-row"><StatusBadge value={item.status} /><ChannelBadge value={item.channel} /></div></div>
        <div className="detail-actions">
          {(item.status === 'DRAFT' || item.status === 'PENDING') && <button className="button button-primary" disabled={loading || error} onClick={() => setAction('schedule')}>{item.status === 'PENDING' ? 'Đổi lịch' : 'Lên lịch'}</button>}
          {item.status === 'FAILED' && <><button className="button button-secondary" disabled={loading || error} onClick={() => setAction('edit')}>Sửa payload</button><button className="button button-danger" disabled={loading || error} onClick={() => setAction('retry')}>Retry</button></>}
          <button className="button button-quiet" onClick={() => setRefresh(value => value + 1)}>Làm mới chi tiết</button>
        </div>
        <section className="detail-section"><h3>Thông tin bản ghi</h3><dl className="detail-grid">
          <div><dt>Event ID</dt><dd className="mono">{item.eventId}</dd></div>
          <div><dt>Event type</dt><dd className="mono">{item.eventType}</dd></div>
          <div><dt>Source</dt><dd className="mono">{item.source}</dd></div>
          <div><dt>Recipient ID</dt><dd className="mono">{item.recipientId || '—'}</dd></div>
          <div className="detail-wide"><dt>Nơi nhận</dt><dd className="mono">{item.recipientContact || '—'}</dd></div>
          {item.channel === 'IN_APP' && <div><dt>Đã đọc (IN_APP)</dt><dd>{item.isRead === null ? '—' : item.isRead ? 'Có' : 'Chưa'}</dd></div>}
          {item.channel === 'IN_APP' && <div><dt>Thời điểm đọc</dt><dd className="mono">{formatDateTime(item.readAt)}</dd></div>}
        </dl></section>
        <section className="detail-section"><h3>Thời gian & retry</h3><dl className="detail-grid">
          <div><dt>Được tạo</dt><dd className="mono">{formatDateTime(item.createdAt)}</dd></div>
          <div><dt>Đã xử lý</dt><dd className="mono">{formatDateTime(item.sentAt)}</dd></div>
          <div><dt>Lịch gửi</dt><dd className="mono">{formatDateTime(item.scheduledAt)}</dd></div>
          <div><dt>Retry tiếp theo</dt><dd className="mono">{formatDateTime(item.nextRetryTime)}</dd></div>
          <div><dt>Số lần retry</dt><dd className="mono">{item.retryCount} / {item.maxRetries}</dd></div>
          <div className="detail-wide"><dt>Lỗi hiện tại</dt><dd className="error-text">{item.errorMessage || '—'}</dd></div>
        </dl></section>
        <section className="detail-section"><div className="section-heading"><h3>Payload</h3><button className="text-link" onClick={() => { void navigator.clipboard.writeText(JSON.stringify(item.payload ?? {}, null, 2)); }}>Sao chép JSON</button></div><pre className="json-view">{JSON.stringify(item.payload ?? {}, null, 2)}</pre></section>
        <section className="detail-section"><h3>Audit timeline</h3>
          {logsError && <ErrorNotice onRetry={() => setRefresh(value => value + 1)} />}
          {logs.length === 0 ? !logsError && <EmptyState title="Chưa có audit log" description="Bản ghi tồn tại nhưng chưa có log chuyển trạng thái xử lý." /> :
            <ol className="timeline">{logs.map(log => <li key={log.id}><span className="timeline-dot" /><div className="timeline-content"><div className="timeline-transition"><span>{log.oldStatus || 'Khởi tạo'}</span><span>→</span><StatusBadge value={log.newStatus} /></div><p>{log.message || 'Chuyển trạng thái'}</p><time className="mono">{formatDateTime(log.createdAt)}</time></div></li>)}</ol>}
        </section>
        </div>}
      </>}
    </DetailModal>
    {item && action === 'schedule' && <ScheduleModal item={item} onClose={() => setAction(null)} onStale={() => setRefresh(value => value + 1)} onSuccess={() => { setAction(null); onMutated('Đã lưu lịch gửi. Bản ghi đang ở trạng thái PENDING.'); }} />}
    {item && action === 'edit' && <UpdateFailedModal item={item} onClose={() => setAction(null)} onStale={() => setRefresh(value => value + 1)} onSuccess={() => { setAction(null); onMutated('Đã lưu nội dung. Bạn có thể retry thông báo sau khi kiểm tra.'); }} />}
    {item && action === 'retry' && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setAction(null); }}><div className="modal" ref={retryDialogRef} role="dialog" aria-modal="true" aria-labelledby="retry-title">
      <span className="eyebrow">Xác nhận thao tác</span><h2 id="retry-title">Retry thông báo FAILED?</h2>
      <p className="muted">BE sẽ reset bộ đếm retry, xóa lỗi và đưa bản ghi về PENDING để scheduler xử lý lại.</p>
      <div className="info-box mono">{item.id}</div>
      <div className="modal-actions"><button className="button button-secondary" autoFocus onClick={() => setAction(null)}>Hủy</button><button className="button button-danger" disabled={acting} onClick={() => void retry()}>{acting ? 'Đang retry…' : 'Xác nhận retry'}</button></div>
    </div></div>}
  </>;
}
