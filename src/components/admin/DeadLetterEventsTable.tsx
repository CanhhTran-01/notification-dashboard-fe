import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { adminApi } from '../../api/adminApi';
import { ApiError } from '../../api/errors';
import { useDialogKeyboard } from '../../hooks/useDialogKeyboard';
import { reportSuccess } from '../../toasts/store';
import type { DeadLetterEventResponse, PageModel } from '../../types/admin';
import { formatDateTime, minimumLoadingDelay } from '../../utils/admin';
import { DetailModal, EmptyState, ErrorNotice, Pagination } from './AdminUi';
import { TableSkeleton } from './Skeletons';

type DlqFilters = { resolved?: boolean; queueName?: string };

export function DeadLetterEventsTable({ revision }: { revision: number }) {
  const [resolvedDraft, setResolvedDraft] = useState('');
  const [queueDraft, setQueueDraft] = useState('');
  const [filters, setFilters] = useState<DlqFilters>({});
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<PageModel<DeadLetterEventResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState<DeadLetterEventResponse | null>(null);
  const [confirmReplay, setConfirmReplay] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const replayDialogRef = useDialogKeyboard<HTMLDivElement>(() => setConfirmReplay(false), confirmReplay);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(false);
    void Promise.allSettled([
      adminApi.getDeadLetterEvents({ ...filters, pageNumber: page, pageSize }, controller.signal),
      minimumLoadingDelay(),
    ]).then(([result]) => {
      if (controller.signal.aborted) return;
      if (result.status === 'fulfilled') {
        if (page > 0 && result.value.page.totalPages <= page) { setPage(0); return; }
        setData(result.value);
      } else { setError(true); }
      setLoading(false);
    });
    return () => controller.abort();
  }, [filters, page, pageSize, revision, refresh]);

  const apply = (event: React.FormEvent) => {
    event.preventDefault();
    setPage(0);
    setFilters({
      ...(resolvedDraft ? { resolved: resolvedDraft === 'true' } : {}),
      ...(queueDraft.trim() ? { queueName: queueDraft.trim() } : {}),
    });
  };

  const replay = async () => {
    if (!selected) return;
    setReplaying(true);
    try {
      await adminApi.replay(selected.id, selected.queueName);
      setConfirmReplay(false); setSelected(null);
      setPage(0); setRefresh(value => value + 1);
      reportSuccess('Đã publish lại event vào external exchange và đánh dấu resolved. Các kênh có thể vẫn đang xử lý.');
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 2005) {
        setConfirmReplay(false); setSelected(null); setPage(0); setRefresh(value => value + 1);
      }
    }
    finally { setReplaying(false); }
  };

  return <div className="page-stack">
    <div className="context-strip context-rose"><strong>Dead-Letter Queue</strong><span>Replay dùng ID dead-letter và queueName của bản ghi. BE hiện luôn publish vào external exchange, kể cả event gốc từ IN_APP.</span></div>
    <section className="panel">
      <div className="panel-header"><div><span className="eyebrow">Tìm kiếm DLQ</span><h2>Bộ lọc event</h2></div></div>
      <form className="filter-panel" onSubmit={apply}><div className="filter-grid dlq-filter-grid">
        <label className="field"><span>Trạng thái</span><select className="select" value={resolvedDraft} onChange={event => setResolvedDraft(event.target.value)}><option value="">Tất cả</option><option value="false">Chưa resolved</option><option value="true">Đã resolved</option></select></label>
        <label className="field"><span>Queue name</span><input className="input mono" value={queueDraft} onChange={event => setQueueDraft(event.target.value)} placeholder="Tên queue" /></label>
      </div><div className="filter-footer dlq-filter-footer"><span className="filter-hint">Queue name dùng để tìm bản ghi, không chọn routing replay.</span><div className="filter-actions"><button type="button" className="button button-quiet" onClick={() => { setResolvedDraft(''); setQueueDraft(''); setPage(0); setFilters({}); }}>Xóa lọc</button><button className="button button-primary">Áp dụng</button></div></div></form>
    </section>
    <section className="panel">
      <div className="panel-header"><div><span className="eyebrow">Broker events</span><h2>Danh sách dead-letter</h2></div><button className="button button-secondary" onClick={() => setRefresh(value => value + 1)}>Làm mới</button></div>
      {loading && !data ? <TableSkeleton columns={7} rows={6} /> : <>
        {error && <ErrorNotice onRetry={() => setRefresh(value => value + 1)} />}
        {loading && data && <p className="data-note loading-note">Đang cập nhật dead-letter…</p>}
        {data && <>
        {data.content.length === 0 ? <EmptyState title="Không có event phù hợp" description="Hãy đổi bộ lọc hoặc kiểm tra dữ liệu DLQ trên BE." /> :
          <div className="table-wrap"><table className="data-table"><thead><tr><th>Dead-letter ID</th><th>Queue</th><th>Lý do lỗi</th><th>Retry</th><th>Trạng thái</th><th>Thời điểm tạo</th><th></th></tr></thead><tbody>
            {data.content.map(event => <tr key={event.id}>
              <td data-label="Dead-letter ID"><button className="text-link mono" title={event.id} onClick={() => setSelected(event)}>{event.id.slice(0, 8)}…</button></td>
              <td data-label="Queue"><span className="code-label" title={event.queueName}>{event.queueName}</span></td>
              <td data-label="Lý do lỗi"><span className="error-clamp" title={event.errorReason}>{event.errorReason || '—'}</span></td>
              <td data-label="Retry" className="mono">{event.retryCount}</td>
              <td data-label="Trạng thái"><span className={`badge ${event.resolved ? 'resolved' : 'unresolved'}`}>{event.resolved ? 'RESOLVED' : 'CHƯA XỬ LÝ'}</span></td>
              <td data-label="Thời điểm tạo" className="mono subdued">{formatDateTime(event.createdAt)}</td>
              <td data-label="Chi tiết"><button className="button button-table" onClick={() => setSelected(event)}>Chi tiết</button></td>
            </tr>)}
          </tbody></table></div>}
        <Pagination data={data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={size => { setPage(0); setPageSize(size); }} />
        </>}
      </>}
    </section>
    {selected && <DetailModal eyebrow="Chi tiết dead-letter event" title="Event DLQ" onClose={() => { setSelected(null); setConfirmReplay(false); }} suspended={confirmReplay}>
      <div className="detail-stack"><div className="detail-heading"><div className="mono detail-id">{selected.id}</div><span className={`badge ${selected.resolved ? 'resolved' : 'unresolved'}`}>{selected.resolved ? 'RESOLVED' : 'CHƯA XỬ LÝ'}</span></div>
        {!selected.resolved && <button className="button button-danger" onClick={() => setConfirmReplay(true)}>Replay event</button>}
        <section className="detail-section"><h3>Thông tin event</h3><dl className="detail-grid"><div className="detail-wide"><dt>Queue name</dt><dd className="mono">{selected.queueName}</dd></div><div><dt>Số lần retry</dt><dd>{selected.retryCount}</dd></div><div><dt>Thời điểm tạo</dt><dd className="mono">{formatDateTime(selected.createdAt)}</dd></div><div className="detail-wide"><dt>Lý do lỗi</dt><dd className="error-text">{selected.errorReason || '—'}</dd></div></dl></section>
        <section className="detail-section"><h3>Payload gốc</h3><pre className="json-view">{selected.payload}</pre></section>
        <p className="data-note">Replay publish vào external exchange và đánh dấu resolved sau khi gọi publish; phản hồi 204 không xác nhận kênh đã gửi xong.</p>
      </div>
    </DetailModal>}
    {selected && confirmReplay && createPortal(<div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setConfirmReplay(false); }}><div className="modal" ref={replayDialogRef} role="dialog" aria-modal="true" aria-labelledby="replay-title">
      <span className="eyebrow">Xác nhận thao tác</span><h2 id="replay-title">Replay event DLQ?</h2>
      <p className="muted">Event sẽ được publish lại vào external exchange. Queue name dưới đây chỉ dùng để tìm đúng bản ghi.</p>
      <div className="info-box mono">{selected.queueName}<small>{selected.id}</small></div>
      <div className="modal-actions"><button className="button button-secondary" autoFocus onClick={() => setConfirmReplay(false)}>Hủy</button><button className="button button-danger" disabled={replaying} onClick={() => void replay()}>{replaying ? 'Đang replay…' : 'Xác nhận replay'}</button></div>
    </div></div>, document.body)}
  </div>;
}
