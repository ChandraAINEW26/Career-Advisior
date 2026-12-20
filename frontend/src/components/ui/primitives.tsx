import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Loader2, Sparkles } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/utils/cn';
import { initialsOf } from '@/utils/format';

const button = cva('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-50 active:scale-[.98]', {
  variants: {
    variant: {
      primary: 'bg-brand-gradient text-white shadow-md shadow-brand-600/25 hover:brightness-110',
      outline: 'border border-brand-300 bg-white text-brand-700 hover:bg-brand-50',
      soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
      ghost: 'text-ink-700 hover:bg-brand-50',
      danger: 'border border-red-300 bg-white text-red-600 hover:bg-red-50',
      dangerSolid: 'bg-red-600 text-white hover:bg-red-700',
      white: 'bg-white text-brand-700 hover:bg-brand-50 shadow',
    },
    size: { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4', lg: 'h-12 px-6 text-base', icon: 'h-9 w-9' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof button> { loading?: boolean }
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, loading, children, disabled, type = 'button', ...p }, ref) => (
  <button ref={ref} type={type} className={cn(button({ variant, size }), className)} disabled={disabled || loading} {...p}>
    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
    {children}
  </button>
));
Button.displayName = 'Button';

const tones = { green: 'bg-emerald-50 text-emerald-700 ring-emerald-200', blue: 'bg-blue-50 text-blue-700 ring-blue-200', orange: 'bg-orange-50 text-orange-700 ring-orange-200', red: 'bg-red-50 text-red-600 ring-red-200', purple: 'bg-brand-50 text-brand-700 ring-brand-200', gray: 'bg-slate-100 text-slate-600 ring-slate-200', yellow: 'bg-amber-50 text-amber-700 ring-amber-200' };
export type Tone = keyof typeof tones;
export const Badge = ({ tone = 'purple', className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) => (
  <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1', tones[tone], className)}>{children}</span>
);
export const statusTone = (s: string): Tone => ({ Applied: 'green', 'In Review': 'yellow', 'Assessment Sent': 'blue', 'Interview Scheduled': 'purple', Selected: 'green', 'Not Selected': 'red', Withdrawn: 'gray', Correct: 'green', Partial: 'yellow', Wrong: 'red', 'Partially Correct': 'yellow', Incorrect: 'red', pending: 'yellow', accepted: 'green', declined: 'red', cancelled: 'gray', Available: 'green', 'This Week': 'yellow', Busy: 'gray' } as Record<string, Tone>)[s] || 'gray';

export const Card = ({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn('card', className)} {...p}>{children}</div>;
export const SectionTitle = ({ icon, title, sub, action }: { icon?: React.ReactNode; title: string; sub?: string; action?: React.ReactNode }) => (
  <div className="mb-3 flex items-start justify-between gap-3">
    <div className="flex items-start gap-2.5">{icon && <span className="mt-0.5 text-brand-600">{icon}</span>}<div><h3 className="text-base font-bold text-ink-900">{title}</h3>{sub && <p className="sub mt-0.5">{sub}</p>}</div></div>
    {action}
  </div>
);

export const Field = ({ label, error, hint, children, required }: { label?: string; error?: string; hint?: string; children: React.ReactNode; required?: boolean }) => (
  <div>
    {label && <label className="label">{label}{required && <span className="text-red-500"> *</span>}</label>}
    {children}
    {hint && !error && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    {error && <p role="alert" className="mt-1 flex items-center gap-1 text-xs text-red-600"><AlertCircle className="h-3 w-3" />{error}</p>}
  </div>
);
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(({ className, invalid, ...p }, ref) => <input ref={ref} aria-invalid={invalid} className={cn('input', invalid && 'border-red-400 focus:border-red-500 focus:ring-red-100', className)} {...p} />);
Input.displayName = 'Input';
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(({ className, invalid, ...p }, ref) => <textarea ref={ref} aria-invalid={invalid} className={cn('input min-h-[88px] resize-y', invalid && 'border-red-400', className)} {...p} />);
Textarea.displayName = 'Textarea';
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { options?: (string | { value: string; label: string })[]; placeholder?: string }>(({ className, options, placeholder, children, ...p }, ref) => (
  <select ref={ref} className={cn('input appearance-none bg-[url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236B6890%27 stroke-width=%273%27><path d=%27m6 9 6 6 6-6%27/></svg>")] bg-[length:12px] bg-[right_12px_center] bg-no-repeat pr-8', className)} {...p}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options?.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    {children}
  </select>
));
Select.displayName = 'Select';
export const Checkbox = ({ checked, onChange, label, disabled, className, id }: { checked: boolean; onChange: (v: boolean) => void; label?: React.ReactNode; disabled?: boolean; className?: string; id?: string }) => (
  <label className={cn('inline-flex cursor-pointer items-center gap-2 text-sm', disabled && 'cursor-not-allowed opacity-50', className)}>
    <input id={id} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-brand-300 accent-brand-600" />
    {label}
  </label>
);
export const Radio = ({ checked, onChange, label, name }: { checked: boolean; onChange: () => void; label: React.ReactNode; name?: string }) => (
  <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm"><input type="radio" name={name} checked={checked} onChange={onChange} className="h-4 w-4 accent-brand-600" />{label}</label>
);
export const Switch = ({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50', checked ? 'bg-brand-600' : 'bg-slate-300')}>
    <span className={cn('inline-block h-5 w-5 transform rounded-full bg-white shadow transition', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
  </button>
);

export const Progress = ({ value, className, color = 'bg-brand-gradient', label }: { value: number; className?: string; color?: string; label?: string }) => (
  <div role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn('h-2 w-full overflow-hidden rounded-full bg-brand-100', className)}>
    <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
);
export const scoreColor = (s: number) => (s >= 85 ? 'bg-emerald-500' : s >= 70 ? 'bg-blue-500' : s >= 50 ? 'bg-amber-500' : 'bg-red-500');
export const Skeleton = ({ className }: { className?: string }) => <div className={cn('skeleton h-4 w-full', className)} aria-hidden />;
export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cn('h-5 w-5 animate-spin text-brand-600', className)} aria-label="Loading" />;
export const PageLoader = ({ rows = 4 }: { rows?: number }) => (
  <div className="space-y-4" role="status" aria-label="Loading content">
    <Skeleton className="h-8 w-64" />
    <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
    {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-16" />)}
  </div>
);
export const EmptyState = ({ title, text, action, icon }: { title: string; text?: string; action?: React.ReactNode; icon?: React.ReactNode }) => (
  <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">{icon || <Inbox className="h-7 w-7" />}</div>
    <h4 className="text-base font-bold text-ink-900">{title}</h4>
    {text && <p className="max-w-sm text-sm text-ink-500">{text}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);
export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div role="alert" className="card flex flex-col items-center gap-2 border-red-200 bg-red-50/50 px-6 py-10 text-center">
    <AlertCircle className="h-8 w-8 text-red-500" />
    <p className="text-sm font-medium text-red-700">{message}</p>
    {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
  </div>
);

export const Avatar = ({ name, color = '#6C47EA', size = 36, className }: { name: string; color?: string; size?: number; className?: string }) => (
  <span aria-hidden className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white', className)} style={{ width: size, height: size, background: `linear-gradient(135deg, ${color}, ${color}cc)`, fontSize: size * 0.38 }}>{initialsOf(name)}</span>
);
export const CompanyLogo = ({ company, size = 44 }: { company?: { logoColor: string; logoText: string; name: string }; size?: number }) => (
  <span role="img" aria-label={company?.name} className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[#ECE8FB] bg-white font-extrabold shadow-sm" style={{ width: size, height: size, color: company?.logoColor, fontSize: size * 0.36 }}>{company?.logoText || '?'}</span>
);

export function Tabs<T extends string>({ tabs, value, onChange, className, variant = 'underline' }: { tabs: { id: T; label: React.ReactNode; icon?: React.ReactNode }[]; value: T; onChange: (v: T) => void; className?: string; variant?: 'underline' | 'pill' }) {
  return (
    <div role="tablist" className={cn('flex gap-1 overflow-x-auto', variant === 'underline' ? 'border-b border-[#ECE8FB]' : 'rounded-xl bg-brand-50 p-1', className)}>
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button key={t.id} role="tab" aria-selected={on} onClick={() => onChange(t.id)} className={cn('flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-semibold transition', variant === 'underline' ? cn('-mb-px border-b-2', on ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-900') : cn('rounded-lg', on ? 'bg-white text-brand-700 shadow-sm' : 'text-ink-500 hover:text-ink-900'))}>
            {t.icon}{t.label}
          </button>
        );
      })}
    </div>
  );
}

export const Pagination = ({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) => {
  if (pages <= 1) return null;
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <Button variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
      {nums.map((n, i) => n === '…' ? <span key={`e${i}`} className="px-1 text-ink-400">…</span> : <button key={n} aria-current={n === page} onClick={() => onChange(n)} className={cn('h-9 min-w-9 rounded-lg px-2 text-sm font-semibold', n === page ? 'bg-brand-600 text-white' : 'text-ink-700 hover:bg-brand-50')}>{n}</button>)}
      <Button variant="outline" size="icon" aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
    </nav>
  );
};

export function ScoreRing({ value, size = 110, stroke = 10, label, sub, color }: { value: number; size?: number; stroke?: number; label?: string; sub?: string; color?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const col = color || (value >= 85 ? '#10B981' : value >= 70 ? '#3B82F6' : value >= 50 ? '#F59E0B' : '#EF4444');
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${label || 'Score'} ${Math.round(value)} out of 100`}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} stroke="#EDE9FE" strokeWidth={stroke} fill="none" /><circle cx={size / 2} cy={size / 2} r={r} stroke={col} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} style={{ transition: 'stroke-dashoffset .8s ease' }} /></svg>
      <div className="absolute text-center leading-tight"><div className="font-extrabold text-ink-900" style={{ fontSize: size * 0.26 }}>{Math.round(value)}</div>{sub && <div className="text-[10px] font-medium text-ink-500">{sub}</div>}</div>
    </div>
  );
}
export const StatCard = ({ icon, label, value, sub, tone = 'bg-brand-50 text-brand-600', onClick, children }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string; tone?: string; onClick?: () => void; children?: React.ReactNode }) => (
  <Card className={cn('p-4', onClick && 'cursor-pointer transition hover:shadow-pop')} {...(onClick ? { onClick, role: 'button', tabIndex: 0, onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && onClick() } : {})}>
    <div className="flex items-center gap-3">
      <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', tone)}>{icon}</span>
      <div className="min-w-0 flex-1"><div className="text-xs font-medium text-ink-500">{label}</div><div className="text-2xl font-extrabold text-ink-900">{value}</div>{sub && <div className="text-xs text-ink-500">{sub}</div>}</div>
      {onClick && <ChevronRight className="h-4 w-4 text-ink-300" />}
    </div>
    {children}
  </Card>
);
export const AiBadge = ({ meta, className }: { meta?: { mode: string; label: string; simulated?: boolean; fallbackReason?: string } | null; className?: string }) => {
  const live = meta?.mode === 'live';
  return <span title={meta?.fallbackReason || meta?.label} className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', live ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200', className)}><Sparkles className="h-3 w-3" />{live ? 'Live AI' : 'Simulated AI'}</span>;
};
export const PageHeader = ({ icon, title, sub, actions, breadcrumb }: { icon?: React.ReactNode; title: string; sub?: string; actions?: React.ReactNode; breadcrumb?: React.ReactNode }) => (
  <div className="mb-5">
    {breadcrumb && <div className="mb-2 text-sm text-ink-500">{breadcrumb}</div>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {icon && <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-md shadow-brand-600/30">{icon}</span>}
        <div><h1 className="h-page">{title}</h1>{sub && <p className="sub">{sub}</p>}</div>
      </div>
      {actions}
    </div>
  </div>
);
