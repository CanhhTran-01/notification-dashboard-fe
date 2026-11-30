import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialogKeyboard } from '../../hooks/useDialogKeyboard';
import type { Channel, NotificationStatus, PageModel } from '../../types/admin';
import { formatNumber } from '../../utils/admin';

const paths = {
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  notifications: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
  failed: 'M12 9v4m0 4h.01M10.3 3.7 2.1 18a2 2 0 0 0 1.7 3h16.4a2 2 0 0 0 1.7-3l-8.2-14.3a2 2 0 0 0-3.4 0z',
  dlq: 'M3 4h18v12l-3 4H6l-3-4V4zM3 14h5l2 3h4l2-3h5',
  create: 'M12 5v14M5 12h14',
  refresh: 'M20 11a8 8 0 1 0-2.2 5.5M20 4v7h-7',
  close: 'M5 5l14 14M19 5 5 19',
  arrow: 'm9 18 6-6-6-6',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
} as const;

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export function StatusBadge({ value }: { value: NotificationStatus }) {
  return <span className={`badge status status-${value.toLowerCase()}`}><span className="badge-dot" />{value}</span>;
}

export function ChannelBadge({ value }: { value: Channel }) {
  return <span className={`badge channel channel-${value.toLowerCase()}`}>{value}</span>;
}

export function ErrorNotice({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="notice notice-error" role="status">
      <div><strong>Không thể cập nhật dữ liệu</strong><span>Nếu có dữ liệu cũ, đó là kết quả từ lần tải thành công trước.</span></div>
      {onRetry && <button className="button button-quiet" onClick={onRetry}>Thử lại</button>}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return <div className="empty-state"><div className="empty-mark">∅</div><strong>{title}</strong>{description && <p>{description}</p>}</div>;
}

export function Pagination<T>({ data, pageSize, onPageChange, onPageSizeChange }: {
  data: PageModel<T>;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const { number, totalPages, totalElements } = data.page;
  return (
    <div className="pagination">
      <span>{formatNumber(totalElements)} bản ghi · Trang {totalPages ? number + 1 : 0}/{totalPages}</span>
      <div className="pagination-controls">
        <label>Hiển thị <select className="select compact" value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))}>
          {[10, 20, 50].map(size => <option key={size} value={size}>{size}</option>)}
        </select></label>
        <button className="button button-secondary" disabled={number <= 0} onClick={() => onPageChange(number - 1)}>Trước</button>
        <button className="button button-secondary" disabled={number + 1 >= totalPages} onClick={() => onPageChange(number + 1)}>Sau</button>
      </div>
    </div>
  );
}

export function DetailModal({ title, eyebrow, onClose, suspended = false, children }: {
  title: string; eyebrow: string; onClose: () => void; suspended?: boolean; children: ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useDialogKeyboard<HTMLDivElement>(onClose, !suspended);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => {
    if (suspended) return;
    closeRef.current?.focus();
  }, [suspended]);

  return createPortal(
    <div className="detail-modal-backdrop" onMouseDown={event => { if (!suspended && event.target === event.currentTarget) onClose(); }}>
      <div className="detail-modal" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-hidden={suspended} inert={suspended}>
        <header className="detail-modal-header">
          <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>
          <button className="icon-button" ref={closeRef} onClick={onClose} aria-label="Đóng"><Icon name="close" /></button>
        </header>
        <div className="detail-modal-body">{children}</div>
      </div>
    </div>, document.body,
  );
}
