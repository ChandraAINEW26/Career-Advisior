import { Bookmark, BookmarkCheck, Briefcase, Clock, Info, MapPin, MoreVertical, Send, SlidersHorizontal, Star, X, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApplyModal, JobDrawer } from '@/features/jobs/JobParts';
import { Badge, Button, Card, Checkbox, CompanyLogo, EmptyState, ErrorState, PageHeader, Pagination, Select, Skeleton, Switch, Tabs } from '@/components/ui/primitives';
import { ConfirmDialog, Dropdown, MenuItem, Modal } from '@/components/ui/overlays';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { cn } from '@/utils/cn';
import { fmtDate, salaryInrNote, salaryRange } from '@/utils/format';

const SALARY = [{ label: 'Any salary', min: '', max: '' }, { label: '₹3L – ₹8L', min: '300000', max: '800000' }, { label: '₹8L – ₹12L', min: '800000', max: '1200000' }, { label: '₹12L – ₹30L', min: '1200000', max: '3000000' }, { label: '₹30L+', min: '3000000', max: '' }];
const ROLES = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Data Scientist', 'DevOps Engineer', 'UI/UX Designer', 'Product Manager', 'QA Engineer', 'Mobile Developer'];
const CITIES = ['Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Mumbai', 'Delhi NCR', 'Noida', 'Kolkata', 'Remote', 'London', 'Berlin', 'Toronto', 'Singapore', 'Dubai', 'Amsterdam', 'Sydney', 'New York', 'Dublin'];

export default function Jobs({ saved = false }: { saved?: boolean }) {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const tab = saved ? 'saved' : sp.get('tab') || 'foryou';
  const [q, setQ] = useState(sp.get('q') || '');
  const dq = useDebounced(q);
  const [f, setF] = useState({ location: '', role: '', salary: 0, type: '', experience: '', workMode: '', minMatch: '', sort: '' });
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [more, setMore] = useState(false);
  const [confirmAuto, setConfirmAuto] = useState(false);
  const [autoBusy, setAutoBusy] = useState(false);
  const [applyJob, setApplyJob] = useState<any>(null);
  const drawerId = sp.get('job');
  useEffect(() => { setPage(1); setSel(new Set()); }, [tab, dq, f]);
  const sal = SALARY[f.salary];
  const params = { tab, q: dq, location: f.location, role: f.role, salaryMin: sal.min, salaryMax: sal.max, type: f.type, experience: f.experience, workMode: f.workMode, minMatch: f.minMatch, sort: f.sort, page, pageSize: 8 };
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/jobs', params), [JSON.stringify(params)]);
  const prefs = useApi<any>(() => api.get('/preferences'));
  const setTab = (t: string) => { const n = new URLSearchParams(sp); n.set('tab', t); n.delete('job'); setSp(n); };
  const items: any[] = data?.items || [];
  const selectable = items.filter((j) => !j.application);
  const allSel = selectable.length > 0 && selectable.every((j) => sel.has(j.id));
  const chips = useMemo(() => [
    f.location && { k: 'location', label: `Location: ${f.location}` }, f.role && { k: 'role', label: `Role: ${f.role}` }, f.salary > 0 && { k: 'salary', label: `Salary: ${sal.label}` }, f.type && { k: 'type', label: `Job Type: ${f.type}` },
    f.experience && { k: 'experience', label: `Experience: ${f.experience}` }, f.workMode && { k: 'workMode', label: `Work mode: ${f.workMode}` }, f.minMatch && { k: 'minMatch', label: `Match ≥ ${f.minMatch}%` },
  ].filter(Boolean) as { k: string; label: string }[], [f]);
  const toggleSave = async (j: any) => { try { if (j.saved) await api.del(`/jobs/${j.id}/save`); else await api.post(`/jobs/${j.id}/save`); toast.success(j.saved ? 'Removed from saved jobs' : 'Job saved'); await refetch(); } catch (e) { toast.error(errMsg(e)); } };
  const runAuto = async () => {
    setAutoBusy(true);
    try { const r = await api.post('/applications/auto-apply', { jobIds: [...sel] }); toast.success(`${r.applied.length} application(s) recorded (simulated)${r.skipped.length ? `, ${r.skipped.length} skipped` : ''}`); if (r.skipped.length) toast.info(r.skipped[0].reason); setSel(new Set()); setConfirmAuto(false); await reload(); } catch (e) { toast.error(errMsg(e)); } finally { setAutoBusy(false); }
  };
  const toggleAuto = async (v: boolean) => { try { await api.put('/preferences', { autoApply: { enabled: v } }); await prefs.refetch(); toast.success(`Auto Apply ${v ? 'enabled' : 'disabled'}`); } catch (e) { toast.error(errMsg(e)); } };
  const tabs = [{ id: 'foryou', label: `For You (${data?.counts.foryou ?? '…'})` }, { id: 'india', label: `India (${data?.counts.india ?? '…'})` }, { id: 'abroad', label: `Abroad (${data?.counts.abroad ?? '…'})` }, { id: 'saved', label: `Saved Jobs (${data?.counts.saved ?? '…'})` }, { id: 'auto', label: `Auto Applied (${data?.counts.auto ?? '…'})` }];
  return (
    <div>
      <PageHeader title={saved ? 'Saved Jobs' : 'Jobs'} sub={saved ? 'Jobs you bookmarked to apply later.' : 'Discover jobs that match your profile, skills and preferences.'} actions={!saved && (
        <div className="flex items-center gap-3">
          <Card className="flex items-center gap-3 px-4 py-2.5"><Zap className={cn('h-5 w-5', prefs.data?.autoApply?.enabled ? 'text-emerald-500' : 'text-ink-300')} /><div className="text-xs"><div className="font-bold">Auto Apply: {prefs.data?.autoApply?.enabled ? 'On' : 'Off'}</div><div className="text-ink-500">Using your saved preferences</div></div><Switch checked={!!prefs.data?.autoApply?.enabled} onChange={toggleAuto} label="Toggle auto apply" /></Card>
          <Button variant="outline" onClick={() => nav('/preferences')}><SlidersHorizontal className="h-4 w-4" />Preferences</Button>
        </div>)} />
      {!saved && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200"><span className="flex-1 basis-72"><b>These are sample jobs</b> for practising. The companies are not hiring through this site, and nothing is sent to them.</span><Button size="sm" onClick={() => nav('/live-jobs')}>See real jobs</Button></div>}
      {!saved && <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-4" />}

      <Card className="mb-4 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Search jobs" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, company or skill" className="input h-9 w-full max-w-xs" />
          <Select aria-label="Location" className="h-9 w-40" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="Location" options={CITIES} />
          <Select aria-label="Role" className="h-9 w-44" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="Role" options={ROLES} />
          <Select aria-label="Salary" className="h-9 w-36" value={String(f.salary)} onChange={(e) => setF({ ...f, salary: Number(e.target.value) })} options={SALARY.map((s, i) => ({ value: String(i), label: s.label }))} />
          <Select aria-label="Job type" className="h-9 w-32" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} placeholder="Job Type" options={['Full-time', 'Internship', 'Contract']} />
          <Select aria-label="Experience" className="h-9 w-32" value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} placeholder="Experience" options={['Fresher', 'Intern', '1–3 years']} />
          <Button variant="outline" size="sm" onClick={() => setMore(true)}><SlidersHorizontal className="h-3.5 w-3.5" />More Filters</Button>
          <Link to="/preferences" className="link ml-auto text-sm">Edit Preferences</Link>
        </div>
        {chips.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-2">{chips.map((c) => <span key={c.k} className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-white px-2.5 py-1 text-xs font-medium">{c.label}<button aria-label={`Remove ${c.label}`} onClick={() => setF({ ...f, [c.k]: c.k === 'salary' ? 0 : '' })}><X className="h-3 w-3" /></button></span>)}<button onClick={() => { setF({ location: '', role: '', salary: 0, type: '', experience: '', workMode: '', minMatch: '', sort: '' }); setQ(''); }} className="text-xs font-semibold text-brand-600">Clear all</button></div>}
      </Card>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECE8FB] bg-white px-4 py-2.5">
        <div className="flex items-center gap-4"><Checkbox checked={allSel} disabled={!selectable.length} onChange={(v) => setSel(v ? new Set(selectable.map((j) => j.id)) : new Set())} label={<span className="font-semibold">Select All ({selectable.length})</span>} /><span className="text-sm text-ink-500">{data?.total ?? 0} jobs found</span></div>
        <div className="flex items-center gap-2"><Select aria-label="Sort" className="h-9 w-36" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} options={[{ value: '', label: 'Sort: Default' }, { value: 'match', label: 'Best match' }, { value: 'recent', label: 'Most recent' }, { value: 'salary', label: 'Highest salary' }]} />
          <Button disabled={!sel.size} onClick={() => setConfirmAuto(true)}><Send className="h-4 w-4" />Auto Apply Selected Jobs ({sel.size})</Button><span title="Auto Apply records applications inside the platform (simulated). Nothing is submitted to external job boards."><Info className="h-4 w-4 text-ink-400" /></span></div>
      </div>

      {error && <ErrorState message={error} onRetry={reload} />}
      {loading && !data && <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>}
      {data && items.length === 0 && <Card>{tab === 'foryou' && !dq && !chips.length ? <EmptyState title="No strong matches yet" text="This tab shows jobs that match you 70% or more, based on your target role, preferences, and the skills in your profile and primary resume. Add more skills to see jobs here." action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => nav('/profile?import=1')}>Import from LinkedIn or Naukri</Button><Button variant="outline" onClick={() => setTab('india')}>Browse all sample jobs</Button></div>} /> : <EmptyState title={saved ? 'No saved jobs yet' : 'No jobs match your filters'} text={saved ? 'Tap the bookmark icon on any job to save it for later.' : 'Try removing some filters or searching with different keywords.'} action={<Button onClick={() => nav('/jobs')}>Browse all jobs</Button>} />}</Card>}
      <ul className="space-y-3">
        {items.map((j) => (
          <li key={j.id}>
            <Card className={cn('p-4 transition hover:shadow-pop', sel.has(j.id) && 'ring-2 ring-brand-400')}>
              <div className="flex flex-wrap items-start gap-4">
                <div className="pt-1"><input type="checkbox" aria-label={`Select ${j.title}`} disabled={!!j.application} checked={sel.has(j.id)} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(j.id); else n.delete(j.id); setSel(n); }} className="h-4 w-4 accent-brand-600 disabled:opacity-30" /></div>
                <CompanyLogo company={j.company} size={52} />
                <div className="min-w-[240px] flex-1 basis-72">
                  <button onClick={() => { const n = new URLSearchParams(sp); n.set('job', j.id); setSp(n); }} className="text-left text-lg font-bold text-ink-900 hover:text-brand-700">{j.title}</button>
                  <div className="flex items-center gap-2 text-sm font-medium text-ink-700">{j.company.name}<Badge tone="gray">Sample</Badge></div>
                  <div className="flex items-center gap-1 text-xs text-ink-500"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{j.company.rating} ({j.company.reviews.toLocaleString()} Reviews)</div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-ink-500">{j.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{j.skills.slice(0, 5).map((s: string) => <span key={s} className="chip">{s}</span>)}{j.skills.length > 5 && <span className="chip">+{j.skills.length - 5} more</span>}</div>
                </div>
                <div className="grid min-w-[250px] gap-1.5 text-sm text-ink-700">
                  <div className="flex items-center gap-2"><Badge tone={j.matchScore >= 90 ? 'green' : j.matchScore >= 75 ? 'blue' : 'yellow'}>{j.matchScore}% Match</Badge></div>
                  <div className="flex items-center gap-1.5 font-semibold"><Briefcase className="h-3.5 w-3.5 text-ink-400" />{salaryRange(j.salary)}</div>
                  {salaryInrNote(j.salary) && <div className="pl-5 text-[11px] text-ink-400">{salaryInrNote(j.salary)}</div>}
                  <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-ink-400" />{j.location.city}, {j.location.country} · {j.workMode}</div>
                  <div className="flex items-center gap-1.5 text-xs text-ink-500"><Clock className="h-3.5 w-3.5 text-ink-400" />{j.type} · {j.experience} · Posted {fmtDate(j.postedAt, { day: '2-digit', month: 'short' })}</div>
                </div>
                <div className="flex min-w-[170px] flex-col items-end gap-2">
                  <div className="flex items-center gap-1">
                    {j.application ? <Badge tone={j.application.appliedVia === 'auto' ? 'green' : 'blue'}>{j.application.appliedVia === 'auto' ? 'Auto Applied' : j.application.status}</Badge> : <Badge tone="purple">Ready to Apply</Badge>}
                    <Dropdown trigger={({ toggle }) => <button aria-label={`More actions for ${j.title}`} onClick={toggle} className="rounded-lg p-1.5 text-ink-500 hover:bg-brand-50"><MoreVertical className="h-4 w-4" /></button>}>
                      {(close) => <><MenuItem onClick={() => { close(); setSp(new URLSearchParams({ ...Object.fromEntries(sp), job: j.id })); }}>View details</MenuItem><MenuItem onClick={() => { close(); void toggleSave(j); }}>{j.saved ? 'Remove from saved' : 'Save job'}</MenuItem><MenuItem onClick={() => { close(); nav(`/resume-builder?tab=compare&jobId=${j.id}`); }}>Compare my resume</MenuItem></>}
                    </Dropdown>
                  </div>
                  {j.application?.appliedAt && <div className="text-[11px] text-ink-500">Applied on: {fmtDate(j.application.appliedAt)}</div>}
                  <div className="flex gap-2">
                    <button aria-label={j.saved ? 'Unsave job' : 'Save job'} aria-pressed={j.saved} onClick={() => toggleSave(j)} className={cn('rounded-lg border p-2', j.saved ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-[#DDD6F7] text-ink-500 hover:bg-brand-50')}>{j.saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}</button>
                    {j.application ? <Button size="sm" variant="outline" onClick={() => setSp(new URLSearchParams({ ...Object.fromEntries(sp), job: j.id }))}>View Details</Button> : <><Button size="sm" variant="outline" onClick={() => nav(`/resume-builder?tab=tailor&jobId=${j.id}`)}>Review & Tailor</Button><Button size="sm" onClick={() => setApplyJob(j)}>Apply</Button></>}
                  </div>
                </div>
              </div>
            </Card>
          </li>))}
      </ul>
      {data && <div className="mt-4 flex items-center justify-between"><span className="text-sm text-ink-500">Showing {(data.page - 1) * data.pageSize + 1}–{Math.min(data.page * data.pageSize, data.total)} of {data.total}</span><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>}

      <Modal open={more} onClose={() => setMore(false)} title="More filters" footer={<Button onClick={() => setMore(false)}>Apply</Button>}>
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Work mode</label><Select value={f.workMode} onChange={(e) => setF({ ...f, workMode: e.target.value })} placeholder="Any" options={['On-site', 'Hybrid', 'Remote']} /></div><div><label className="label">Minimum match score</label><Select value={f.minMatch} onChange={(e) => setF({ ...f, minMatch: e.target.value })} placeholder="Any" options={['60', '70', '80', '90']} /></div></div>
      </Modal>
      <ConfirmDialog open={confirmAuto} onClose={() => setConfirmAuto(false)} loading={autoBusy} onConfirm={runAuto} title={`Auto apply to ${sel.size} job(s)?`} confirmLabel="Auto Apply" message={<><p>Your primary resume will be used and the applications will be tracked in My Applications.</p><p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 ring-1 ring-amber-200"><b>Simulated:</b> applications are recorded within this platform only. Nothing is submitted to external job boards without a configured integration and your approval.</p></>} />
      {applyJob && <ApplyModal job={applyJob} open onClose={() => setApplyJob(null)} onApplied={() => void reload()} />}
      <JobDrawer jobId={drawerId} onClose={() => { const n = new URLSearchParams(sp); n.delete('job'); setSp(n); }} onChanged={() => void refetch()} />
    </div>
  );
}
