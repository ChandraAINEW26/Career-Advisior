import { Bell, Briefcase, CalendarDays, CheckCheck, Mic, Trash2, Users, FileText, Code2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, EmptyState, ErrorState, PageHeader, PageLoader, Pagination, Tabs } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

const ICON: Record<string, any> = { interview: CalendarDays, job: Briefcase, application: Briefcase, mentor: Users, community: Users, resume: FileText, coding: Code2, mock: Mic };
export default function Notifications() {
  const nav = useNavigate();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/notifications', { unread: tab === 'unread' ? 'true' : '', page, pageSize: 10 }), [tab, page]);
  const act = async (fn: () => Promise<unknown>, msg?: string) => { try { await fn(); if (msg) toast.success(msg); await refetch(); window.dispatchEvent(new Event('notifications:changed')); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div>
      <PageHeader title="Notifications" sub="Interview reminders, application updates, mentor requests and community activity." actions={<Button variant="outline" onClick={() => act(() => api.post('/notifications/read-all'), 'All notifications marked as read')}><CheckCheck className="h-4 w-4" />Mark all as read</Button>} />
      <Tabs tabs={[{ id: 'all', label: `All (${data?.total ?? '…'})` }, { id: 'unread', label: `Unread (${data?.unreadCount ?? '…'})` }]} value={tab} onChange={(t) => { setTab(t); setPage(1); }} className="mb-4" />
      {error && <ErrorState message={error} onRetry={reload} />}
      {loading && !data && <PageLoader />}
      {data && data.items.length === 0 && <Card><EmptyState icon={<Bell className="h-8 w-8" />} title="You're all caught up" text="New notifications will appear here." /></Card>}
      <ul className="space-y-2">
        {data?.items.map((n: any) => { const I = ICON[n.type] || Bell; return (
          <li key={n.id}><Card className={cn('flex items-start gap-3 p-4', !n.read && 'border-brand-300 bg-brand-50/50')}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700"><I className="h-5 w-5" /></span>
            <button className="min-w-0 flex-1 text-left" onClick={() => { void act(() => api.patch(`/notifications/${n.id}`, { read: true })); if (n.link) nav(n.link); }}>
              <div className="flex items-center gap-2 font-semibold">{n.title}{!n.read && <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="unread" />}</div>
              <p className="text-sm text-ink-600">{n.message}</p><span className="text-xs text-ink-400">{timeAgo(n.createdAt)}</span>
            </button>
            <Button size="sm" variant="ghost" onClick={() => act(() => api.patch(`/notifications/${n.id}`, { read: !n.read }))}>{n.read ? 'Mark unread' : 'Mark read'}</Button>
            <button aria-label="Delete notification" onClick={() => act(() => api.del(`/notifications/${n.id}`), 'Notification removed')} className="rounded-lg p-2 text-ink-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
          </Card></li>); })}
      </ul>
      {data && data.total > 10 && <div className="mt-4 flex justify-end"><Pagination page={page} pages={Math.ceil(data.total / 10)} onChange={setPage} /></div>}
    </div>
  );
}
