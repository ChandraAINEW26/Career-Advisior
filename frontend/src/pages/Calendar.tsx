import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { Link2, MapPin, Plus, RefreshCw, Trash2, Unplug } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, ErrorState, Field, Input, PageHeader, Select, Skeleton, Tabs, Textarea } from '@/components/ui/primitives';
import { ConfirmDialog, Modal } from '@/components/ui/overlays';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { fmtDateTime } from '@/utils/format';

const TYPE_COLOR: Record<string, string> = { interview: '#6C47EA', meeting: '#2563EB', reminder: '#D97706', mentoring: '#059669', other: '#64748B' };
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const blank = () => { const s = new Date(); s.setHours(s.getHours() + 1, 0, 0, 0); return { id: '', title: '', type: 'meeting', company: '', start: local(s), end: local(new Date(s.getTime() + 3600000)), location: 'Online', link: '', notes: '', reminderMinutes: '30' }; };

export default function Calendar() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const [view, setView] = useState<'interviews' | 'all'>('interviews');
  const { data: events, error, loading, reload, refetch } = useApi<any[]>(() => api.get('/calendar/events'));
  const sync = useApi<any>(() => api.get('/calendar/sync'));
  const [form, setForm] = useState<any>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<any>(null);
  const [acct, setAcct] = useState<{ provider: string; account: string } | null>(null);
  const ref = useRef<any>(null);
  useEffect(() => { if (sp.get('new') === '1') { setForm(blank()); const n = new URLSearchParams(sp); n.delete('new'); setSp(n, { replace: true }); } }, [sp, setSp]);
  const shown = (events || []).filter((e) => (view === 'all' ? true : e.type === 'interview')).filter((e) => e.status !== 'cancelled');
  const openEvent = (e: any) => setForm({ id: e.id, title: e.title, type: e.type, company: e.company || '', start: local(new Date(e.start)), end: local(new Date(e.end)), location: e.location || '', link: e.link || '', notes: e.notes || '', reminderMinutes: String(e.reminderMinutes ?? 0), source: e.source, applicationId: e.applicationId });
  const save = async () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (new Date(form.end) <= new Date(form.start)) e.end = 'End time must be after the start time';
    setErrs(e); if (Object.keys(e).length) return;
    setBusy(true);
    const body = { title: form.title.trim(), type: form.type, company: form.company, start: new Date(form.start).toISOString(), end: new Date(form.end).toISOString(), location: form.location, link: form.link, notes: form.notes, reminderMinutes: Number(form.reminderMinutes) };
    try { if (form.id) await api.put(`/calendar/events/${form.id}`, body); else await api.post('/calendar/events', body); toast.success(form.id ? 'Event updated' : 'Event created'); setForm(null); await refetch(); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  const remove = async () => { try { await api.del(`/calendar/events/${del.id}`); toast.success('Event deleted'); setDel(null); setForm(null); await refetch(); } catch (x) { toast.error(errMsg(x)); } };
  const connect = async () => { if (!acct) return; try { await api.post(`/calendar/sync/${acct.provider}/connect`, { account: acct.account || undefined }); toast.success(`${acct.provider} calendar connected (simulated)`); setAcct(null); await sync.refetch(); } catch (x) { toast.error(errMsg(x)); } };
  const syncNow = async (p: string) => { try { const r = await api.post(`/calendar/sync/${p}`); toast.success(r.message || 'Calendar synced (simulated)'); await Promise.all([sync.refetch(), refetch()]); } catch (x) { toast.error(errMsg(x)); } };
  const disc = async (p: string) => { try { await api.del(`/calendar/sync/${p}`); toast.info('Calendar disconnected'); await sync.refetch(); } catch (x) { toast.error(errMsg(x)); } };
  const upcoming = (events || []).filter((e) => new Date(e.end) > new Date() && e.status !== 'cancelled').sort((a, b) => +new Date(a.start) - +new Date(b.start)).slice(0, 5);
  return (
    <div>
      <PageHeader title="Interview Calendar" sub="All your interviews and meetings in one place, in sync with Outlook and Gmail." actions={<Button onClick={() => setForm(blank())}><Plus className="h-4 w-4" />New Meeting</Button>} />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between"><Tabs variant="pill" tabs={[{ id: 'interviews', label: 'Job Interviews' }, { id: 'all', label: 'All Events' }]} value={view} onChange={setView} /><div className="flex items-center gap-3 text-xs">{Object.entries(TYPE_COLOR).map(([k, c]) => <span key={k} className="flex items-center gap-1 capitalize"><i className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{k}</span>)}</div></div>
          {error && <ErrorState message={error} onRetry={reload} />}
          {loading && !events ? <Skeleton className="h-[560px]" /> : (
            <FullCalendar ref={ref} eventTextColor="#fff" plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]} initialView="timeGridWeek" height={640} nowIndicator allDaySlot={false} slotMinTime="07:00:00" slotMaxTime="22:00:00" firstDay={1}
              headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
              events={shown.map((e) => ({ id: e.id, title: e.title, start: e.start, end: e.end, backgroundColor: TYPE_COLOR[e.type] || '#64748B', borderColor: TYPE_COLOR[e.type] || '#64748B' }))}
              eventClick={(i) => { const e = (events || []).find((x) => x.id === i.event.id); if (e) openEvent(e); }}
              dateClick={(i) => { const s = new Date(i.date); const b = blank(); setForm({ ...b, start: local(s), end: local(new Date(s.getTime() + 3600000)) }); }} />)}
        </Card>
        <div className="space-y-5">
          <Card className="p-4"><h3 className="mb-3 font-bold">Upcoming</h3>
            {!upcoming.length && <p className="text-sm text-ink-500">No upcoming events. Schedule an interview from My Applications.</p>}
            <ul className="space-y-2">{upcoming.map((e) => <li key={e.id}><button onClick={() => openEvent(e)} className="w-full rounded-xl border border-[#ECE8FB] p-3 text-left hover:bg-brand-50"><div className="flex items-center justify-between"><span className="text-sm font-semibold">{e.title}</span><Badge tone={e.type === 'interview' ? 'purple' : 'blue'}>{e.type}</Badge></div><div className="text-xs text-ink-500">{fmtDateTime(e.start)}</div>{e.company && <div className="text-xs text-ink-500">{e.company}</div>}</button></li>)}</ul></Card>
          <Card className="p-4"><h3 className="mb-1 font-bold">Connected calendars</h3><p className="mb-3 text-[11px] text-amber-700">Simulated adapters – no data leaves this app until real OAuth is configured.</p>
            {(['outlook', 'gmail'] as const).map((p) => { const s = sync.data?.[p]; return <div key={p} className="mb-2 rounded-xl border border-[#ECE8FB] p-3"><div className="flex items-center justify-between"><b className="text-sm capitalize">{p === 'gmail' ? 'Google (Gmail)' : 'Outlook'}</b><Badge tone={s?.connected ? 'green' : 'gray'}>{s?.connected ? 'Connected' : 'Not connected'}</Badge></div>
              {s?.connected ? <><p className="mt-1 text-xs text-ink-500">{s.account} · last sync {s.lastSync ? fmtDateTime(s.lastSync) : 'never'}</p><div className="mt-2 flex gap-2"><Button size="sm" variant="outline" onClick={() => syncNow(p)}><RefreshCw className="h-3.5 w-3.5" />Sync now</Button><Button size="sm" variant="ghost" onClick={() => disc(p)}><Unplug className="h-3.5 w-3.5" />Disconnect</Button></div></> : <Button size="sm" className="mt-2" onClick={() => setAcct({ provider: p, account: '' })}>Connect</Button>}</div>; })}</Card>
        </div>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit event' : 'New meeting'} footer={<>{form?.id && <Button variant="danger" className="mr-auto" onClick={() => setDel(form)}><Trash2 className="h-4 w-4" />Delete</Button>}<Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} onClick={save}>{form?.id ? 'Save changes' : 'Create event'}</Button></>}>
        {form && <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Title" required error={errs.title}><Input invalid={!!errs.title} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field></div>
          <Field label="Type"><Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} options={['interview', 'meeting', 'reminder', 'mentoring', 'other']} /></Field>
          <Field label="Company / with"><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
          <Field label="Start" required><Input type="datetime-local" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
          <Field label="End" required error={errs.end}><Input type="datetime-local" invalid={!!errs.end} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></Field>
          <Field label="Location"><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
          <Field label="Reminder"><Select value={form.reminderMinutes} onChange={(e) => setForm({ ...form, reminderMinutes: e.target.value })} options={[{ value: '0', label: 'None' }, { value: '15', label: '15 min before' }, { value: '30', label: '30 min before' }, { value: '60', label: '1 hour before' }, { value: '1440', label: '1 day before' }]} /></Field>
          <div className="sm:col-span-2"><Field label="Meeting link"><Input value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://" /></Field></div>
          <div className="sm:col-span-2"><Field label="Notes"><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div>
          {form.id && form.type === 'interview' && <div className="flex gap-2 sm:col-span-2"><Button size="sm" variant="soft" onClick={() => nav('/mock-interview')}>Practice mock interview</Button>{form.link && <a className="link flex items-center gap-1 text-sm" href={form.link} target="_blank" rel="noreferrer"><Link2 className="h-4 w-4" />Join link</a>}{form.location && <span className="flex items-center gap-1 text-sm text-ink-500"><MapPin className="h-4 w-4" />{form.location}</span>}</div>}
        </div>}
      </Modal>
      <ConfirmDialog open={!!del} danger onClose={() => setDel(null)} onConfirm={remove} title="Delete event?" confirmLabel="Delete" message={`"${del?.title}" will be removed from your calendar.`} />
      <Modal open={!!acct} onClose={() => setAcct(null)} title={`Connect ${acct?.provider === 'gmail' ? 'Google' : 'Outlook'} calendar`} footer={<><Button variant="outline" onClick={() => setAcct(null)}>Cancel</Button><Button onClick={connect}>Connect (simulated)</Button></>}>
        <p className="mb-3 text-sm text-ink-500">This demo uses a simulated provider adapter. In production this step would redirect to the provider's OAuth consent screen.</p>
        <Field label="Account email (optional)"><Input type="email" value={acct?.account || ''} onChange={(e) => setAcct(acct && { ...acct, account: e.target.value })} /></Field>
      </Modal>
    </div>
  );
}
