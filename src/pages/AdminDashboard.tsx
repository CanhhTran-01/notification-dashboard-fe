import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { API_BASE_URL } from '../config';
import { CreateDraftForm } from '../components/admin/CreateDraftForm';
import { DashboardOverview } from '../components/admin/DashboardOverview';
import { DeadLetterEventsTable } from '../components/admin/DeadLetterEventsTable';
import { Icon } from '../components/admin/AdminUi';
import { NotificationDetailModal } from '../components/admin/NotificationDetailModal';
import { NotificationsTable } from '../components/admin/NotificationsTable';
import { PageSkeleton } from '../components/admin/Skeletons';

type Tab = 'dashboard' | 'notifications' | 'failed' | 'dlq';
const tabs: { id: Tab; label: string; icon: 'overview' | 'notifications' | 'failed' | 'dlq'; description: string }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: 'overview', description: 'Thống kê và hoạt động gần đây của Notification Service.' },
  { id: 'notifications', label: 'Thông báo', icon: 'notifications', description: 'Tra cứu toàn bộ notification theo trạng thái, kênh và thời gian.' },
  { id: 'failed', label: 'Xử lý lỗi', icon: 'failed', description: 'Kiểm tra notification FAILED, sửa payload và retry.' },
  { id: 'dlq', label: 'Dead-letter queue', icon: 'dlq', description: 'Kiểm tra và replay event broker trong DLQ.' },
];

function tabFromHash(): Tab {
  const value = window.location.hash.slice(1);
  return tabs.find(tab => tab.id === value)?.id ?? 'dashboard';
}

function PageTransition({ tab, children }: { tab: Tab; children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 420);
    return () => window.clearTimeout(timer);
  }, []);

  return <div className="page-transition">
    {!ready && <PageSkeleton tab={tab} />}
    <div className={ready ? 'page-transition-content is-ready' : 'page-transition-content is-waiting'} aria-hidden={!ready}>{children}</div>
  </div>;
}

export function AdminDashboard() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [revision, setRevision] = useState(0);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [draftOpen, setDraftOpen] = useState(() => window.location.hash === '#create');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth <= 900);
  const draftDialogRef = useRef<HTMLDivElement>(null);
  const draftTriggerRef = useRef<HTMLElement | null>(null);

  const closeDraft = useCallback(() => {
    if (window.location.hash === '#create') window.history.replaceState(null, '', `#${tab}`);
    setDraftOpen(false);
  }, [tab]);

  const openDraft = () => {
    draftTriggerRef.current = document.activeElement as HTMLElement;
    setDetailId(null);
    setDraftOpen(true);
  };

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#create') { setDraftOpen(true); setDetailId(null); return; }
      setTab(tabFromHash()); setDraftOpen(false); setDetailId(null);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!draftOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    draftDialogRef.current?.querySelector('input')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeDraft(); return; }
      if (event.key !== 'Tab' || !draftDialogRef.current) return;
      const focusable = Array.from(draftDialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary'))
        .filter(element => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      draftTriggerRef.current?.focus();
    };
  }, [draftOpen, closeDraft]);

  const navigate = (next: Tab) => {
    window.location.hash = next;
    setTab(next);
    setDraftOpen(false);
    setDetailId(null);
  };

  const mutated = (message: string) => {
    setRevision(value => value + 1);
    toast.success(message, { duration: 5000 });
  };

  const current = tabs.find(item => item.id === tab)!;
  return <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
    <aside className="sidebar" id="admin-sidebar">
      <div className="brand"><div className="brand-mark"><Icon name="notifications" size={21} /></div><div className="brand-copy"><strong>NotifyOps</strong><small>ADMIN PORTAL</small></div><button type="button" className="sidebar-toggle" aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} aria-controls="admin-sidebar" aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} onClick={() => setSidebarCollapsed(value => !value)}><Icon name="arrow" size={16} /></button></div>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Điều hướng chính">{tabs.map(item => <a key={item.id} href={`#${item.id}`} aria-label={item.label} title={sidebarCollapsed ? item.label : undefined} aria-current={tab === item.id ? 'page' : undefined} className={tab === item.id && !draftOpen ? 'nav-item active' : 'nav-item'} onClick={event => { event.preventDefault(); navigate(item.id); }}><Icon name={item.icon} size={18} /><span>{item.label}</span>{tab === item.id && !draftOpen && <span className="nav-active-mark" />}</a>)}<button type="button" className={draftOpen ? 'nav-item nav-item-button active' : 'nav-item nav-item-button'} aria-label="Tạo draft" title={sidebarCollapsed ? 'Tạo draft' : undefined} aria-expanded={draftOpen} aria-haspopup="dialog" onClick={openDraft}><Icon name="create" size={18} /><span>Tạo draft</span>{draftOpen && <span className="nav-active-mark" />}</button></nav>
      <p className="sidebar-note">Theo dõi và xử lý thông báo</p>
    </aside>

    <div className="workspace">
      <header className="topbar"><div className="breadcrumbs"><span>Notification Service</span><Icon name="arrow" size={15} /><strong>{current.label}</strong></div><div className="topbar-actions"><span className="api-tag" title={API_BASE_URL}>{API_BASE_URL}</span><button className="button button-secondary" onClick={() => setRevision(value => value + 1)}><Icon name="refresh" size={16} />Làm mới</button></div></header>
      <main className="page-content">
        <div className="page-intro"><div><h1>{current.label}</h1><p>{current.description}</p></div><button className="button button-primary" onClick={openDraft}><Icon name="create" size={17} />Tạo draft</button></div>
        <PageTransition key={tab} tab={tab}>
          {tab === 'dashboard' && <DashboardOverview revision={revision} onOpenDetail={setDetailId} onNavigate={navigate} />}
          {tab === 'notifications' && <NotificationsTable mode="all" revision={revision} onOpenDetail={setDetailId} />}
          {tab === 'failed' && <NotificationsTable mode="failed" revision={revision} onOpenDetail={setDetailId} />}
          {tab === 'dlq' && <DeadLetterEventsTable revision={revision} />}
        </PageTransition>
      </main>
    </div>
    {draftOpen && <div className="modal-backdrop draft-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeDraft(); }}>
      <div className="draft-dialog" ref={draftDialogRef} role="dialog" aria-modal="true" aria-labelledby="draft-dialog-title">
        <header className="draft-dialog-header"><div><span className="eyebrow">Soạn thông báo</span><h2 id="draft-dialog-title">Tạo notification draft</h2></div><button className="icon-button" onClick={closeDraft} aria-label="Đóng khung tạo draft"><Icon name="close" /></button></header>
        <div className="draft-dialog-body"><CreateDraftForm onCreated={item => { closeDraft(); mutated('Đã tạo draft. Kiểm tra chi tiết và lên lịch khi sẵn sàng.'); setDetailId(item.id); }} /></div>
      </div>
    </div>}
    {detailId && <NotificationDetailModal id={detailId} revision={revision} onClose={() => setDetailId(null)} onMutated={mutated} />}
    <Toaster position="bottom-right" toastOptions={{ style: { background: '#16213a', color: '#fff', fontSize: '13px', maxWidth: '440px' } }} />
  </div>;
}
