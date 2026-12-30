import { CalendarClock, ChevronRight, Eye, FileText, Trash2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ScheduleInterviewModal } from '@/features/jobs/JobParts';
import { Badge, Button, Card, CompanyLogo, EmptyState, ErrorState, PageHeader, PageLoader, Pagination, Select, StatCard, Tabs, statusTone } from '@/components/ui/primitives';
import { ConfirmDialog, Drawer, Dropdown, MenuItem } from '@/components/ui/overlays';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { fmtDate, fmtDateTime, mmss } from '@/utils/format';

const STATUSES = ['Applied', 'In Review', 'Assessment Sent', 'Interview Scheduled', 'Selected', 'Not Selected', 'Withdrawn'];
export default function Applications() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') || 'applied') as 'applied' | 'reports';
  return (
    <div>
      <PageHeader title="My Applications" sub="Track every job you applied to, plus your interview preparation reports." />
      <Tabs tabs={[{ id: 'applied', label: 'Applied Jobs' }, { id: 'reports', label: 'My Interview Preparation Reports' }]} value={tab} onChange={(t) => setSp({ tab: t })} className="mb-4" />
      {tab === 'applied' ? <Applied /> : <Reports />}
    </div>
  );
}

function Applied() {
  const [f, setF] = useState({ q: '', status: '', company: '', location: '', sort: 'latest' });
  const dq = useDebounced(f.q);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<string | null>(null);
  const [sched, setSched] = useState<any>(null);
  const [confirm, setConfirm] = useState<{ kind: 'withdraw' | 'delete'; app: any } | null>(null);
  useEffect(() => setPage(1), [dq, f.status, f.company, f.location, f.sort]);
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/applications', { ...f, q: dq, page, pageSize: 8 }), [dq, f.status, f.company, f.location, f.sort, page]);
  const run = async () => { if (!confirm) return; try { if (confirm.kind === 'withdraw') await api.post(`/applications/${confirm.app.id}/withdraw`); else await api.del(`/applications/${confirm.app.id}`); toast.success(confirm.kind === 'withdraw' ? 'Application withdrawn' : 'Application removed'); setConfirm(null); await refetch(); } catch (e) { toast.error(errMsg(e)); } };
  const setStatus = async (a: any, status: string) => { try { await api.patch(`/applications/${a.id}/status`, { status }); toast.success(`Status updated to ${status}`); await refetch(); } catch (e) { toast.error(errMsg(e)); } };
  const st = data?.stats;
  return (
    <>
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<FileText className="h-5 w-5" />} label="Total Applications" value={st?.total ?? '–'} /><StatCard icon={<Eye className="h-5 w-5" />} label="In Progress" value={st?.inProgress ?? '–'} tone="bg-blue-50 text-blue-600" /><StatCard icon={<CalendarClock className="h-5 w-5" />} label="Interviews Scheduled" value={st?.interviewScheduled ?? '–'} tone="bg-amber-50 text-amber-600" /><StatCard icon={<FileText className="h-5 w-5" />} label="Completed" value={st?.completed ?? '–'} tone="bg-emerald-50 text-emerald-600" />
      </div>
      <Card className="mb-4 flex flex-wrap items-center gap-2 p-3">
        <input aria-label="Search applications" className="input h-9 w-full max-w-xs" placeholder="Search job title or company" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <Select aria-label="Status" className="h-9 w-44" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} placeholder="All statuses" options={STATUSES} />
        <Select aria-label="Company" className="h-9 w-40" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} placeholder="All companies" options={data?.facets.companies || []} />
        <Select aria-label="Location" className="h-9 w-40" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="All locations" options={data?.facets.locations || []} />
        <Select aria-label="Sort" className="h-9 w-36" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} options={[{ value: 'latest', label: 'Latest first' }, { value: 'oldest', label: 'Oldest first' }, { value: 'match', label: 'Best match' }]} />
      </Card>
      {error && <ErrorState message={error} onRetry={reload} />}
      {loading && !data && <PageLoader />}
      {data && !data.items.length && <Card><EmptyState title="No applications found" text="Apply to jobs from Job Discovery and track them here." action={<Link to="/jobs"><Button>Discover jobs</Button></Link>} /></Card>}
      {data?.items.length > 0 && <Card className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="bg-brand-50/60"><th className="th">Job</th><th className="th">Location</th><th className="th">Applied on</th><th className="th">Match</th><th className="th">Status</th><th className="th">Next step</th><th className="th text-right">Actions</th></tr></thead>
        <tbody>{data.items.map((a: any) => <tr key={a.id} className="border-t border-[#F0ECFB] hover:bg-brand-50/30">
          <td className="td"><div className="flex items-center gap-3"><CompanyLogo company={a.company} size={38} /><div><button onClick={() => setDetail(a.id)} className="text-left font-semibold hover:text-brand-700">{a.job.title}</button><div className="text-xs text-ink-500">{a.company.name}</div></div></div></td>
          <td className="td">{[a.job.location.city, a.job.location.country].filter(Boolean).join(', ')}</td><td className="td">{fmtDate(a.appliedAt)}<div className="text-[11px] text-ink-400">{a.appliedVia === 'auto' ? 'Auto applied' : a.appliedVia === 'external' ? 'Applied on job site' : 'Manual'}</div></td><td className="td"><Badge tone={a.matchScore >= 85 ? 'green' : 'blue'}>{a.matchScore === null ? '–' : `${a.matchScore}%`}</Badge></td>
          <td className="td"><Badge tone={statusTone(a.status)}>{a.status}</Badge></td><td className="td text-xs text-ink-600">{a.nextStep}</td>
          <td className="td text-right"><Dropdown trigger={({ toggle }) => <Button size="sm" variant="outline" onClick={toggle}>Actions<ChevronRight className="h-3 w-3 rotate-90" /></Button>}>{(close) => <>
            <MenuItem onClick={() => { close(); setDetail(a.id); }}>View details & timeline</MenuItem>
            {!['Withdrawn', 'Not Selected', 'Selected'].includes(a.status) && <MenuItem icon={<CalendarClock className="h-4 w-4" />} onClick={() => { close(); setSched(a); }}>Schedule interview</MenuItem>}
            <MenuItem onClick={() => { close(); if (a.job.url) window.open(a.job.url, '_blank', 'noopener,noreferrer'); else window.location.assign(`/jobs?job=${a.jobId}`); }}>View job posting</MenuItem>
            <div className="my-1 border-t border-[#F0ECFB] px-3 pt-1 text-[10px] font-semibold uppercase text-ink-400">Update status</div>
            {['In Review', 'Assessment Sent', 'Selected', 'Not Selected'].filter((s) => s !== a.status).map((s) => <MenuItem key={s} onClick={() => { close(); void setStatus(a, s); }}>{s}</MenuItem>)}
            {a.status !== 'Withdrawn' && <MenuItem icon={<XCircle className="h-4 w-4" />} danger onClick={() => { close(); setConfirm({ kind: 'withdraw', app: a }); }}>Withdraw</MenuItem>}
            <MenuItem icon={<Trash2 className="h-4 w-4" />} danger onClick={() => { close(); setConfirm({ kind: 'delete', app: a }); }}>Remove from list</MenuItem></>}</Dropdown></td></tr>)}</tbody></table></Card>}
      {data && <div className="mt-4 flex items-center justify-between"><span className="text-sm text-ink-500">{data.total} application(s)</span><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>}
      <AppDrawer id={detail} onClose={() => setDetail(null)} />
      {sched && <ScheduleInterviewModal open appId={sched.id} title={`${sched.job.title} – ${sched.company.name}`} onClose={() => setSched(null)} onDone={() => void refetch()} />}
      <ConfirmDialog open={!!confirm} danger onClose={() => setConfirm(null)} onConfirm={run} title={confirm?.kind === 'withdraw' ? 'Withdraw application?' : 'Remove application?'} confirmLabel={confirm?.kind === 'withdraw' ? 'Withdraw' : 'Remove'} message={confirm ? `${confirm.app.job.title} at ${confirm.app.company.name}. ${confirm.kind === 'delete' ? 'This removes it from your tracker.' : 'You can re-apply later.'}` : ''} />
    </>
  );
}

function AppDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, loading } = useApi<any>(() => api.get(`/applications/${id}`), [id], { enabled: !!id });
  return <Drawer open={!!id} onClose={onClose} title="Application details">{loading && <PageLoader rows={2} />}{data && <div className="space-y-4">
    <div className="flex items-center gap-3"><CompanyLogo company={data.company} size={48} /><div><div className="font-bold">{data.job.title}</div><div className="text-sm text-ink-500">{data.company.name}</div></div><Badge tone={statusTone(data.status)}>{data.status}</Badge></div>
    <p className="rounded-lg bg-brand-50 p-3 text-sm">Next step: {data.nextStep}</p>
    <div><h4 className="mb-2 font-bold">Timeline</h4><ol className="space-y-3 border-l-2 border-brand-200 pl-4">{[...data.timeline].reverse().map((t: any, i: number) => <li key={i} className="relative"><span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand-600" /><div className="text-sm font-semibold">{t.status}</div><div className="text-xs text-ink-500">{fmtDateTime(t.at)}{t.note ? ` · ${t.note}` : ''}</div></li>)}</ol></div>
    {data.job.url ? <a href={data.job.url} target="_blank" rel="noreferrer" className="link text-sm">Open on Adzuna</a> : <Link to={`/jobs?job=${data.jobId}`} className="link text-sm">Open job posting</Link>}</div>}</Drawer>;
}

function Reports() {
  const nav = useNavigate();
  const [f, setF] = useState({ q: '', kind: '', role: '', experience: '', sort: 'latest' });
  const dq = useDebounced(f.q);
  const [page, setPage] = useState(1);
  const [del, setDel] = useState<any>(null);
  useEffect(() => setPage(1), [dq, f.kind, f.role, f.experience, f.sort]);
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/reports', { ...f, q: dq, page, pageSize: 8 }), [dq, f.kind, f.role, f.experience, f.sort, page]);
  const retake = async (r: any) => { try { const isCode = r.category === 'code'; const s = await api.post(`/${isCode ? 'coding' : 'interviews'}/reports/${r.id}/retake`); nav(isCode ? `/code-test/session/${s.id}` : `/mock-interview/session/${s.id}`); } catch (e) { toast.error(errMsg(e)); } };
  const remove = async () => { try { await api.del(`/${del.category === 'code' ? 'coding' : 'interviews'}/reports/${del.id}`); toast.success('Report deleted'); setDel(null); await refetch(); } catch (e) { toast.error(errMsg(e)); } };
  const st = data?.stats;
  return <>
    <div className="mb-4 grid gap-4 sm:grid-cols-4"><StatCard icon={<FileText className="h-5 w-5" />} label="Total Reports" value={st?.total ?? '–'} /><StatCard icon={<FileText className="h-5 w-5" />} label="Excellent (85+)" value={st?.excellent ?? '–'} tone="bg-emerald-50 text-emerald-600" /><StatCard icon={<FileText className="h-5 w-5" />} label="Good (70–84)" value={st?.good ?? '–'} tone="bg-blue-50 text-blue-600" /><StatCard icon={<FileText className="h-5 w-5" />} label="Average score" value={data ? `${data.avg}%` : '–'} tone="bg-amber-50 text-amber-600" /></div>
    <Card className="mb-4 flex flex-wrap items-center gap-2 p-3"><input aria-label="Search reports" className="input h-9 w-full max-w-xs" placeholder="Search role or type" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      <Select aria-label="Type" className="h-9 w-44" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} placeholder="All types" options={['Audio Interview', 'Video Interview', 'Text Interview', 'Code Test']} />
      <Select aria-label="Role" className="h-9 w-44" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="All roles" options={data?.facets.roles || []} />
      <Select aria-label="Experience" className="h-9 w-44" value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} placeholder="All experience" options={data?.facets.experience || []} />
      <Select aria-label="Sort" className="h-9 w-36" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} options={[{ value: 'latest', label: 'Latest first' }, { value: 'oldest', label: 'Oldest first' }, { value: 'score', label: 'Highest score' }]} /></Card>
    {error && <ErrorState message={error} onRetry={reload} />}{loading && !data && <PageLoader />}
    {data && !data.items.length && <Card><EmptyState title="No reports yet" text="Complete a mock interview or code test to see your report here." action={<Link to="/mock-interview"><Button>Start mock interview</Button></Link>} /></Card>}
    {data?.items.length > 0 && <Card className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="bg-brand-50/60"><th className="th">Type</th><th className="th">Role</th><th className="th">Experience</th><th className="th">Date</th><th className="th">Duration</th><th className="th">Score</th><th className="th text-right">Actions</th></tr></thead><tbody>
      {data.items.map((r: any) => <tr key={r.id} className="border-t border-[#F0ECFB] hover:bg-brand-50/30"><td className="td"><Badge tone={r.category === 'code' ? 'blue' : 'purple'}>{r.kind}</Badge></td><td className="td font-medium">{r.role}</td><td className="td">{r.experience}</td><td className="td">{fmtDate(r.createdAt)}</td><td className="td">{mmss(r.durationSec)}</td><td className="td"><Badge tone={r.score >= 85 ? 'green' : r.score >= 70 ? 'blue' : 'orange'}>{r.score}% · {r.grade}</Badge></td>
        <td className="td text-right"><div className="flex justify-end gap-1"><Button size="sm" variant="outline" onClick={() => nav(r.link)}>View report</Button><Button size="sm" variant="ghost" onClick={() => retake(r)}>Retake</Button><button aria-label="Delete report" onClick={() => setDel(r)} className="rounded-lg p-2 text-ink-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></Card>}
    {data && <div className="mt-4 flex justify-end"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>}
    <ConfirmDialog open={!!del} danger onClose={() => setDel(null)} onConfirm={remove} title="Delete this report?" confirmLabel="Delete" message="This permanently deletes the report and its session data." />
  </>;
}
