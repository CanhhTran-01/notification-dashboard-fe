import { useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { CHANNELS, SOURCES, STATUSES } from '../../types/admin';
import type { NotificationFilters, NotificationResponse, NotificationStats } from '../../types/admin';
import { formatDateTime, formatNumber, getErrorMessage, minimumLoadingDelay } from '../../utils/admin';
import { ChannelBadge, EmptyState, ErrorNotice, StatusBadge } from './AdminUi';
import { NotificationFilterBar } from './NotificationFilterBar';
import { DashboardSkeleton, TableSkeleton } from './Skeletons';

const percentFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const donutRadius = 80;
const donutCircumference = 2 * Math.PI * donutRadius;

export function DashboardOverview({ revision, onOpenDetail, onNavigate }: {
  revision: number;
  onOpenDetail: (id: string) => void;
  onNavigate: (tab: 'notifications' | 'failed') => void;
}) {
  const [filters, setFilters] = useState<NotificationFilters>({});
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [recent, setRecent] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recentError, setRecentError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      setRecentError('');
      const [statsResult, recentResult] = await Promise.allSettled([
        adminApi.getStats(filters, controller.signal),
        adminApi.getFailedNotifications(0, 5, controller.signal),
        minimumLoadingDelay(),
      ]);
      if (controller.signal.aborted) return;
      if (statsResult.status === 'fulfilled') setStats(statsResult.value);
      else { setStats(null); setError(getErrorMessage(statsResult.reason)); }
      if (recentResult.status === 'fulfilled') setRecent(recentResult.value.content);
      else { setRecent([]); setRecentError(getErrorMessage(recentResult.reason)); }
      setLoading(false);
    }
    void load();
    return () => controller.abort();
  }, [filters, revision, refresh]);

  const total = stats?.totalNotifications ?? 0;
  const statusTotal = STATUSES.reduce((sum, status) => sum + (stats?.byStatus[status] ?? 0), 0);
  let arcOffset = 0;
  const donutSlices = STATUSES.flatMap(status => {
    const count = stats?.byStatus[status] ?? 0;
    if (count <= 0 || statusTotal === 0) return [];
    const arcLength = count / statusTotal * donutCircumference;
    const gap = count === statusTotal ? 0 : Math.min(3, arcLength * .18);
    const slice = { status, length: arcLength - gap, offset: arcOffset };
    arcOffset += arcLength;
    return [slice];
  });
  return (
    <div className="page-stack">
      <section className="panel">
        <div className="panel-header"><div><span className="eyebrow">Bộ lọc thống kê</span><h2>Phạm vi dữ liệu</h2></div></div>
        <NotificationFilterBar onApply={setFilters} />
      </section>

      {loading ? <DashboardSkeleton /> : error ? <ErrorNotice message={error} onRetry={() => setRefresh(value => value + 1)} /> : stats && <>
        <section className="metric-grid" aria-label="Chỉ số chính">
          {([
            ['Tổng bản ghi', total, 'total'],
            ['Đã xử lý', stats.byStatus.SENT, 'sent'],
            ['Cần xử lý', stats.byStatus.FAILED, 'failed'],
            ['Đang chờ', stats.byStatus.PENDING, 'pending'],
          ] as const).map(([label, value, tone]) =>
            <div className={`metric-card metric-${tone}`} key={label}>
              <div className="metric-top"><span>{label}</span><span className="metric-marker" /></div>
              <strong>{formatNumber(value)}</strong>
              <small>{tone === 'total' ? 'Notification theo bộ lọc' : `Trạng thái ${tone === 'sent' ? 'SENT' : tone === 'failed' ? 'FAILED' : 'PENDING'}`}</small>
            </div>,
          )}
        </section>
        <p className="data-note">Mỗi kênh của cùng một event là một bản ghi. SENT là trạng thái xử lý của BE, không xác nhận người dùng đã đọc; PUSH hiện được mô phỏng.</p>

        <div className="analytics-grid">
          <section className="panel analytics-status">
            <div className="panel-header"><div><span className="eyebrow">Phân bổ</span><h2>Theo trạng thái</h2></div><span className="panel-meta">{formatNumber(total)} bản ghi</span></div>
            <div className="distribution-list">
              {STATUSES.map(status => {
                const count = stats.byStatus[status] ?? 0;
                return <div className="distribution-row" key={status}>
                  <StatusBadge value={status} />
                  <div className="distribution-track"><div className={`distribution-fill tone-${status.toLowerCase()}`} style={{ width: `${total ? count / total * 100 : 0}%` }} /></div>
                  <strong>{formatNumber(count)}</strong>
                </div>;
              })}
            </div>
            <figure className="status-visual">
              <div className="donut-graphic">
                <svg className="status-donut" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
                  <circle className="donut-base" cx="110" cy="110" r={donutRadius} />
                  {donutSlices.map(slice => <circle key={slice.status} className={`donut-segment tone-${slice.status.toLowerCase()}`} cx="110" cy="110" r={donutRadius} strokeDasharray={`${slice.length} ${donutCircumference}`} strokeDashoffset={-slice.offset} />)}
                </svg>
                <div className="donut-center"><strong>{formatNumber(statusTotal)}</strong><span>bản ghi</span></div>
              </div>
              <figcaption className="status-legend">
                <div className="status-legend-heading"><span className="eyebrow">Tỷ trọng</span><h3>Trạng thái trong phạm vi</h3></div>
                {statusTotal === 0 && <p className="status-legend-empty">Chưa có bản ghi theo bộ lọc hiện tại.</p>}
                <ul className="status-legend-list">{STATUSES.map(status => {
                  const count = stats.byStatus[status] ?? 0;
                  return <li className={count === 0 ? 'status-legend-item is-zero' : 'status-legend-item'} key={status}>
                    <span className={`status-legend-dot tone-${status.toLowerCase()}`} aria-hidden="true" />
                    <span>{status}</span>
                    <strong>{statusTotal ? percentFormatter.format(count / statusTotal * 100) : '0'}%</strong>
                  </li>;
                })}</ul>
              </figcaption>
            </figure>
          </section>
          <div className="analytics-side">
            <section className="panel">
              <div className="panel-header"><div><span className="eyebrow">Phân bổ</span><h2>Theo kênh</h2></div></div>
              <div className="summary-list">
                {CHANNELS.map(channel => <div className="summary-row" key={channel}><ChannelBadge value={channel} /><strong>{formatNumber(stats.byChannel[channel])}</strong></div>)}
              </div>
            </section>
            <section className="panel">
              <div className="panel-header"><div><span className="eyebrow">Phân bổ</span><h2>Theo source</h2></div></div>
              <div className="summary-list">
                {SOURCES.map(source => <div className="summary-row" key={source}><span className="code-label">{source}</span><strong>{formatNumber(stats.bySource[source])}</strong></div>)}
              </div>
            </section>
          </div>
        </div>
      </>}

      <section className="panel">
        <div className="panel-header">
          <div><span className="eyebrow">Vận hành · toàn hệ thống</span><h2>Thông báo lỗi gần đây</h2></div>
          <button className="button button-secondary" onClick={() => onNavigate('failed')}>Xem màn xử lý lỗi</button>
        </div>
        {loading ? <TableSkeleton rows={3} /> : recentError ? <ErrorNotice message={recentError} onRetry={() => setRefresh(value => value + 1)} /> : recent.length === 0 ?
          <EmptyState title="Chưa có thông báo FAILED" description="Danh sách lỗi mới nhất hiện đang trống." /> :
          <div className="table-wrap"><table className="data-table"><thead><tr><th>Notification / Event</th><th>Kênh</th><th>Người nhận</th><th>Lỗi</th><th>Thời điểm tạo</th><th></th></tr></thead>
            <tbody>{recent.map(item => <tr key={item.id}>
              <td data-label="Notification / Event"><button className="text-link mono" onClick={() => onOpenDetail(item.id)}>{item.id.slice(0, 8)}…</button><small className="cell-sub mono">{item.eventId}</small></td>
              <td data-label="Kênh"><ChannelBadge value={item.channel} /></td>
              <td data-label="Người nhận"><span className="cell-primary">{item.recipientId || '—'}</span><small className="cell-sub">{item.recipientContact || '—'}</small></td>
              <td data-label="Lỗi"><span className="error-clamp" title={item.errorMessage || ''}>{item.errorMessage || '—'}</span></td>
              <td data-label="Thời điểm tạo" className="mono subdued">{formatDateTime(item.createdAt)}</td>
              <td data-label="Chi tiết"><button className="button button-table" onClick={() => onOpenDetail(item.id)}>Chi tiết</button></td>
            </tr>)}</tbody></table></div>}
      </section>
      <div className="page-bottom-link"><button className="text-link" onClick={() => onNavigate('notifications')}>Mở toàn bộ danh sách thông báo →</button></div>
    </div>
  );
}
