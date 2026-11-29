function Block({ className = '' }: { className?: string }) {
  return <span className={`skeleton-block ${className}`} />;
}

function PanelHeading() {
  return <div className="skeleton-panel-heading"><Block className="skeleton-kicker" /><Block className="skeleton-title" /></div>;
}

export function DashboardSkeleton() {
  return <div className="dashboard-skeleton" role="status" aria-label="Đang tải thống kê">
    <div className="metric-grid" aria-hidden="true">{Array.from({ length: 4 }, (_, index) =>
      <div className="metric-card skeleton-metric" key={index}><div className="skeleton-metric-top"><Block className="skeleton-label" /><Block className="skeleton-dot" /></div><Block className="skeleton-number" /><Block className="skeleton-caption" /></div>,
    )}</div>
    <div className="analytics-grid" aria-hidden="true">
      <section className="panel skeleton-analytics"><div className="panel-header"><PanelHeading /></div><div className="skeleton-analytics-rows">{Array.from({ length: 8 }, (_, index) =>
        <div className="skeleton-distribution-row" key={index}><Block className="skeleton-badge" /><Block className="skeleton-track" /><Block className="skeleton-small-number" /></div>,
      )}</div></section>
      <div className="analytics-side">{[0, 1].map(section => <section className="panel" key={section}><div className="panel-header"><PanelHeading /></div><div className="skeleton-summary-rows">{Array.from({ length: 3 }, (_, index) => <div className="skeleton-summary-row" key={index}><Block className="skeleton-badge" /><Block className="skeleton-small-number" /></div>)}</div></section>)}</div>
    </div>
  </div>;
}

export function TableSkeleton({ columns = 6, rows = 5 }: { columns?: number; rows?: number }) {
  return <div className="table-skeleton" role="status" aria-label="Đang tải danh sách">
    <div className="table-skeleton-scroll" aria-hidden="true">
      <div className="table-skeleton-row table-skeleton-head" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>{Array.from({ length: columns }, (_, index) => <Block key={index} />)}</div>
      {Array.from({ length: rows }, (_, row) => <div className="table-skeleton-row" key={row} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>{Array.from({ length: columns }, (_, column) => <Block key={column} />)}</div>)}
    </div>
    <div className="table-skeleton-footer" aria-hidden="true"><Block /><Block /></div>
  </div>;
}

export function DetailSkeleton() {
  return <div className="detail-stack detail-skeleton" role="status" aria-label="Đang tải chi tiết">
    <div className="detail-heading" aria-hidden="true"><Block className="skeleton-detail-id" /><Block className="skeleton-badge" /></div>
    <div className="skeleton-actions" aria-hidden="true"><Block /><Block /></div>
    {[0, 1, 2].map(section => <section className="detail-section" key={section} aria-hidden="true"><Block className="skeleton-title" /><div className="skeleton-detail-grid">{Array.from({ length: section === 2 ? 2 : 6 }, (_, index) => <div key={index}><Block className="skeleton-label" /><Block className="skeleton-detail-value" /></div>)}</div></section>)}
  </div>;
}

export function PageSkeleton({ tab }: { tab: 'dashboard' | 'notifications' | 'failed' | 'dlq' }) {
  return <div className="page-stack page-skeleton" aria-label="Đang chuyển trang" role="status">
    {tab === 'failed' || tab === 'dlq' ? <div className="skeleton-context" aria-hidden="true"><Block /></div> : null}
    <section className="panel" aria-hidden="true"><div className="panel-header"><PanelHeading /></div><div className="skeleton-filter-grid">{Array.from({ length: tab === 'dlq' || tab === 'failed' ? 2 : 3 }, (_, index) => <div className="skeleton-field" key={index}><Block className="skeleton-label" /><Block className="skeleton-input" /></div>)}</div></section>
    {tab === 'dashboard' ? <><DashboardSkeleton /><section className="panel"><div className="panel-header"><PanelHeading /></div><TableSkeleton rows={3} /></section></> :
      <section className="panel"><div className="panel-header"><PanelHeading /></div><TableSkeleton columns={tab === 'failed' ? 8 : 7} rows={6} /></section>}
  </div>;
}
