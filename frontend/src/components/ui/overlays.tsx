import { X } from 'lucide-react';
import * as React from 'react';
import { createPortal } from 'react-dom';
import { useUi } from '@/store/ui';
import { cn } from '@/utils/cn';
import { Button } from './primitives';

function useEscape(open: boolean, onClose: () => void) {
  React.useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', h);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = prev; };
  }, [open, onClose]);
}
export function Modal({ open, onClose, title, children, footer, size = 'md', subtitle }: { open: boolean; onClose: () => void; title: React.ReactNode; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  useEscape(open, onClose);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  if (!open) return null;
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} className={cn('flex max-h-[92vh] w-full animate-pop flex-col rounded-t-2xl bg-white shadow-pop sm:rounded-2xl', w)}>
        <div className="flex items-start justify-between gap-3 border-b border-[#ECE8FB] px-5 py-4">
          <div><h2 className="text-lg font-bold text-ink-900">{title}</h2>{subtitle && <p className="sub">{subtitle}</p>}</div>
          <button aria-label="Close dialog" onClick={onClose} className="rounded-lg p-1.5 text-ink-500 hover:bg-brand-50"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[#ECE8FB] px-5 py-3">{footer}</div>}
      </div>
    </div>, document.body);
}
export function Drawer({ open, onClose, title, children, footer, width = 'max-w-xl' }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; width?: string }) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] bg-ink-900/40 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" className={cn('absolute right-0 top-0 flex h-full w-full animate-pop flex-col bg-white shadow-pop', width)}>
        <div className="flex items-center justify-between border-b border-[#ECE8FB] px-5 py-4"><h2 className="text-lg font-bold text-ink-900">{title}</h2><button aria-label="Close panel" onClick={onClose} className="rounded-lg p-1.5 text-ink-500 hover:bg-brand-50"><X className="h-5 w-5" /></button></div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[#ECE8FB] px-5 py-3">{footer}</div>}
      </aside>
    </div>, document.body);
}
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger, loading }: { open: boolean; onClose: () => void; onConfirm: () => void | Promise<void>; title: string; message: React.ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant={danger ? 'dangerSolid' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <div className="text-sm text-ink-700">{message}</div>
    </Modal>
  );
}

/** Accessible dropdown menu (click to open, Esc / outside click to close, arrow-key navigation). */
export function Dropdown({ trigger, children, align = 'right', className, panelClassName }: { trigger: (p: { open: boolean; toggle: () => void }) => React.ReactNode; children: (close: () => void) => React.ReactNode; align?: 'left' | 'right'; className?: string; panelClassName?: string }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') || [])];
        if (!items.length) return; e.preventDefault();
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div ref={ref} className={cn('relative', className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && <div role="menu" className={cn('absolute z-50 mt-2 min-w-[200px] animate-pop rounded-xl border border-[#ECE8FB] bg-white p-1.5 shadow-pop', align === 'right' ? 'right-0' : 'left-0', panelClassName)}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
export const MenuItem = ({ icon, children, onClick, danger, disabled }: { icon?: React.ReactNode; children: React.ReactNode; onClick?: () => void; danger?: boolean; disabled?: boolean }) => (
  <button role="menuitem" disabled={disabled} onClick={onClick} className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition focus:bg-brand-50 disabled:opacity-40', danger ? 'text-red-600 hover:bg-red-50' : 'text-ink-700 hover:bg-brand-50')}>{icon}{children}</button>
);

export function ToastHost() {
  const { toasts, dismiss } = useUi();
  return createPortal(
    <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} role="status" className={cn('pointer-events-auto flex animate-pop items-start gap-2 rounded-xl border bg-white px-4 py-3 text-sm shadow-pop', t.kind === 'success' && 'border-emerald-200', t.kind === 'error' && 'border-red-200', t.kind === 'info' && 'border-brand-200')}>
          <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', t.kind === 'success' ? 'bg-emerald-500' : t.kind === 'error' ? 'bg-red-500' : 'bg-brand-500')} />
          <span className="flex-1 text-ink-900">{t.message}</span>
          <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="text-ink-400 hover:text-ink-900"><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>, document.body);
}
