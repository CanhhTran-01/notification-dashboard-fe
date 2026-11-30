import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { dismissToast, getToasts, subscribeToasts } from './store';
import type { AppToast } from './store';

function ToastCard({ item }: { item: AppToast }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remaining = useRef(item.duration);
  const started = useRef(0);
  const hovering = useRef(false);
  const focused = useRef(false);

  const pause = () => {
    if (!timer.current || remaining.current === null) return;
    clearTimeout(timer.current);
    timer.current = null;
    remaining.current = Math.max(0, remaining.current - (Date.now() - started.current));
  };
  const resume = () => {
    if (timer.current || remaining.current === null || hovering.current || focused.current) return;
    started.current = Date.now();
    timer.current = setTimeout(() => dismissToast(item.id), remaining.current);
  };

  useEffect(() => {
    resume();
    return () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
    // The timer belongs to this toast for its entire lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  return <div className={`app-toast app-toast-${item.kind}`} role={item.kind === 'error' ? 'alert' : 'status'} aria-live={item.kind === 'error' ? 'assertive' : 'polite'}
    onMouseEnter={() => { hovering.current = true; pause(); }}
    onMouseLeave={() => { hovering.current = false; resume(); }}
    onFocusCapture={() => { focused.current = true; pause(); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { focused.current = false; resume(); } }}>
    <span className="app-toast-icon" aria-hidden="true">{item.kind === 'error' ? '!' : '✓'}</span>
    <div className="app-toast-copy"><strong>{item.title}</strong><p>{item.message}</p></div>
    <button type="button" className="app-toast-close" aria-label="Đóng thông báo" onClick={() => dismissToast(item.id)}>×</button>
  </div>;
}

export function AppToasts() {
  const items = useSyncExternalStore(subscribeToasts, getToasts);
  return createPortal(<div className="app-toast-region" aria-label="Thông báo hệ thống">{items.map(item => <ToastCard key={item.id} item={item} />)}</div>, document.body);
}
