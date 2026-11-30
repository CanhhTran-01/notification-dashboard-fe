import { useEffect, useRef, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import type { NotificationFilters, NotificationResponse, PageModel } from '../../types/admin';
import { formatDateTime, minimumLoadingDelay } from '../../utils/admin';
import { ChannelBadge, EmptyState, ErrorNotice, Pagination, StatusBadge } from './AdminUi';
import { NotificationFilterBar } from './NotificationFilterBar';
import { TableSkeleton } from './Skeletons';

export function NotificationsTable({ mode, revision, onOpenDetail }: {
  mode: 'all' | 'failed';
  revision: number;
  onOpenDetail: (id: string) => void;
}) {
  const [filters, setFilters] = useState<NotificationFilters>({});
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<PageModel<NotificationResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const lastRevision = useRef(revision);

  useEffect(() => {
    if (lastRevision.current !== revision) {
      lastRevision.current = revision;
      if (page !== 0) { setPage(0); return; }
    }
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    void Promise.allSettled([
      adminApi.getNotifications(mode === 'failed' ? { ...filters, status: 'FAILED' } : filters, page, pageSize, controller.signal),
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
  }, [mode, filters, page, pageSize, revision, refresh]);

  return (
    <div className="page-stack">
      {mode === 'failed' && <div className="context-strip"><strong>Retry notification FAILED</strong><span>Sửa payload nếu cần, sau đó retry bản ghi MySQL để scheduler xử lý lại. Thao tác này khác replay event DLQ.</span></div>}
      <section className="panel">
        <div className="panel-header"><div><span className="eyebrow">Tìm kiếm</span><h2>{mode === 'failed' ? 'Lọc thông báo lỗi' : 'Lọc thông báo'}</h2></div></div>
        <NotificationFilterBar hideStatus={mode === 'failed'} onApply={next => { setPage(0); setFilters(next); }} />
      </section>
      <section className="panel">
        <div className="panel-header">
          <div><span className="eyebrow">{mode === 'failed' ? 'Trạng thái FAILED' : 'Tất cả trạng thái'}</span><h2>{mode === 'failed' ? 'Danh sách cần xử lý' : 'Danh sách thông báo'}</h2></div>
          <button className="button button-secondary" onClick={() => setRefresh(value => value + 1)}>Làm mới</button>
        </div>
        {loading && !data ? <TableSkeleton columns={mode === 'failed' ? 8 : 7} rows={6} /> : <>
          {error && <ErrorNotice onRetry={() => setRefresh(value => value + 1)} />}
          {loading && data && <p className="data-note loading-note">Đang cập nhật danh sách…</p>}
          {data && <>
          {data.content.length === 0 ? <EmptyState title="Không có thông báo phù hợp" description="Hãy đổi bộ lọc hoặc kiểm tra dữ liệu trên BE." /> :
            <div className="table-wrap"><table className="data-table"><thead><tr>
              <th>Notification / Event</th><th>Người nhận</th><th>Kênh</th><th>Source</th>
              {mode === 'all' && <th>Trạng thái</th>}
              {mode === 'failed' && <><th>Lỗi</th><th>Retry</th></>}
              <th>Thời điểm tạo</th><th></th>
            </tr></thead><tbody>{data.content.map(item => <tr key={item.id}>
              <td data-label="Notification / Event"><button className="text-link mono" onClick={() => onOpenDetail(item.id)} title={item.id}>{item.id.slice(0, 8)}…</button><small className="cell-sub mono" title={item.eventId}>{item.eventId}</small></td>
              <td data-label="Người nhận"><span className="cell-primary">{item.recipientId || '—'}</span><small className="cell-sub" title={item.recipientContact || ''}>{item.recipientContact || '—'}</small></td>
              <td data-label="Kênh"><ChannelBadge value={item.channel} /></td>
              <td data-label="Source"><span className="code-label">{item.source}</span></td>
              {mode === 'all' && <td data-label="Trạng thái"><StatusBadge value={item.status} /></td>}
              {mode === 'failed' && <><td data-label="Lỗi"><span className="error-clamp" title={item.errorMessage || ''}>{item.errorMessage || '—'}</span></td><td data-label="Retry" className="mono">{item.retryCount}/{item.maxRetries}</td></>}
              <td data-label="Thời điểm tạo" className="mono subdued">{formatDateTime(item.createdAt)}</td>
              <td data-label="Chi tiết"><button className="button button-table" onClick={() => onOpenDetail(item.id)}>Chi tiết</button></td>
            </tr>)}</tbody></table></div>}
          <Pagination data={data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={size => { setPage(0); setPageSize(size); }} />
          </>}
        </>}
      </section>
    </div>
  );
}
