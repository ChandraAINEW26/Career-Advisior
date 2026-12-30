import { BookOpen, CheckCircle2, ExternalLink, FileText, Plus, Sparkles, Trash2, PlayCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AiBadge, Badge, Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, PageLoader, Pagination, Progress, ScoreRing, SectionTitle, Select, Textarea } from '@/components/ui/primitives';
import { ConfirmDialog, Modal } from '@/components/ui/overlays';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { fmtDate } from '@/utils/format';

export default function InterviewPrep() {
  const plan = useApi<any>(() => api.get('/prep/plan'));
  const opts = useApi<any>(() => api.get('/interviews/options'));
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState('');
  const nav = useNavigate();
  const gen = async () => { setBusy(true); try { await api.post('/prep/plan/generate', role ? { role } : {}); await plan.refetch(); toast.success('Preparation plan regenerated from your latest reports'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const p = plan.data;
  return (
    <div>
      <PageHeader title="AI Interview Preparation" sub="A personalised study plan built from your resume, interview and code test performance." actions={<div className="flex gap-2"><Select aria-label="Role to prepare for" className="w-52" value={role || p?.targetRole || ''} onChange={(e) => setRole(e.target.value)} options={[...new Set([...(p ? [p.targetRole] : []), ...(opts.data?.roles || [])])] as string[]} /><Button loading={busy} onClick={gen}><Sparkles className="h-4 w-4" />{p ? 'Regenerate plan' : 'Generate plan'}</Button></div>} />
      {plan.error && <ErrorState message={plan.error} onRetry={plan.reload} />}
      {plan.loading && !p && <PageLoader />}
      {!plan.loading && !p && !plan.error && <Card><EmptyState title="No preparation plan yet" text="Generate a plan from your resume and past practice sessions." action={<Button loading={busy} onClick={gen}>Generate plan</Button>} /></Card>}
      {p && <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5"><SectionTitle title="Your profile" /><dl className="space-y-1 text-sm"><div className="flex justify-between"><dt className="text-ink-500">Target role</dt><dd className="font-semibold">{p.targetRole}</dd></div><div className="flex justify-between"><dt className="text-ink-500">Experience</dt><dd className="font-semibold">{p.experience}</dd></div><div className="flex justify-between"><dt className="text-ink-500">Generated</dt><dd className="font-semibold">{fmtDate(p.generatedAt)}</dd></div></dl><div className="mt-3 flex flex-wrap gap-1.5">{p.focusAreas.map((f: string) => <Badge key={f} tone="orange">Focus: {f}</Badge>)}</div>{p.rationale && <p className="mt-3 text-xs text-ink-500">{p.rationale}</p>}<div className="mt-3"><AiBadge meta={{ mode: p.source, label: p.source === 'mock' ? 'Simulated AI (rule-based plan)' : 'Live AI plan', simulated: p.source === 'mock' }} /></div></Card>
        <Card className="flex items-center justify-around p-5"><div className="text-center">{p.performance.interview ? <ScoreRing value={p.performance.interview.score} size={90} label={`${p.performance.interview.score}%`} /> : <div className="grid h-[90px] place-items-center text-xs text-ink-400">No interview</div>}<Link className="link mt-1 inline-block text-xs" to={p.performance.interview ? `/reports/interview/${p.performance.interview.id}` : '/mock-interview'}>Mock interview</Link></div><div className="text-center">{p.performance.code ? <ScoreRing value={p.performance.code.score} size={90} label={`${p.performance.code.score}%`} /> : <div className="grid h-[90px] place-items-center text-xs text-ink-400">No code test</div>}<Link className="link mt-1 inline-block text-xs" to={p.performance.code ? `/reports/code/${p.performance.code.id}` : '/mock-interview?tab=code'}>Code test</Link></div></Card>
        <Card className="p-5"><SectionTitle title="Practise next" /><div className="space-y-2"><Button className="w-full" variant="outline" onClick={() => nav('/mock-interview')}>Take a mock interview</Button><Button className="w-full" variant="outline" onClick={() => nav('/mock-interview?tab=code')}>Take a code test</Button><Button className="w-full" variant="outline" onClick={() => nav('/career-coach?ask=Help%20me%20prepare%20for%20my%20next%20interview')}>Ask AI Career Coach</Button></div></Card>
        <div className="lg:col-span-3"><Card className="p-5"><SectionTitle title="4-week preparation plan" /><ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{p.weeks.map((w: any) => <li key={w.week} className="rounded-xl border border-[#ECE8FB] p-4"><div className="mb-1 text-xs font-bold text-brand-600">WEEK {w.week}</div><div className="font-bold">{w.title}</div><p className="mb-2 text-xs text-ink-500">{w.goal}</p><div className="mb-2 flex flex-wrap gap-1">{w.topics.map((t: string) => <span key={t} className="chip">{t}</span>)}</div><ul className="space-y-1.5">{w.resources.map((r: any) => <li key={r.id} className="flex items-start gap-1.5 text-xs">{r.progress === 'completed' ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> : <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />}<a href={r.url} target="_blank" rel="noreferrer" className="hover:text-brand-700">{r.title}</a></li>)}</ul></li>)}</ol></Card></div>
      </div>}
      <Library roles={opts.data?.roles} onChanged={() => void plan.refetch()} />
    </div>
  );
}

function Library({ onChanged }: { roles?: string[]; onChanged: () => void }) {
  const [f, setF] = useState({ q: '', topic: '', technology: '', level: '', contributor: '', type: '', sort: 'latest' });
  const dq = useDebounced(f.q); const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [dq, f.topic, f.technology, f.level, f.contributor, f.type, f.sort]);
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/prep/resources', { ...f, q: dq, page, pageSize: 8 }), [dq, f.topic, f.technology, f.level, f.contributor, f.type, f.sort, page]);
  const [add, setAdd] = useState(false); const [del, setDel] = useState<any>(null);
  const prog = async (r: any, status: string) => { try { await api.put(`/prep/resources/${r.id}/progress`, { status }); await refetch(); onChanged(); } catch (e) { toast.error(errMsg(e)); } };
  const fa = data?.facets;
  return <Card className="p-5"><SectionTitle title="Interview Preparation Topics" sub="Community-curated study material" action={<Button size="sm" onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Add Resource</Button>} />
    <div className="mb-3 flex flex-wrap gap-2"><input aria-label="Search topics" className="input h-9 w-56" placeholder="Search topics" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      <Select aria-label="Topic" className="h-9 w-36" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="Topic Area" options={fa?.topics || []} /><Select aria-label="Technology" className="h-9 w-36" value={f.technology} onChange={(e) => setF({ ...f, technology: e.target.value })} placeholder="Technology" options={fa?.technologies || []} /><Select aria-label="Level" className="h-9 w-36" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} placeholder="Level" options={fa?.levels || []} /><Select aria-label="Contributor" className="h-9 w-40" value={f.contributor} onChange={(e) => setF({ ...f, contributor: e.target.value })} placeholder="Added by" options={fa?.contributors || []} /><Select aria-label="Type" className="h-9 w-32" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} placeholder="Type" options={fa?.types || []} /></div>
    {error && <ErrorState message={error} onRetry={reload} />}{loading && !data && <PageLoader rows={3} />}
    {data && !data.items.length && <EmptyState title="No resources match" text="Try different filters or add your own resource." />}
    {data?.items.length > 0 && <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="bg-brand-50/60"><th className="th">Topic</th><th className="th">Area</th><th className="th">Technology</th><th className="th">Level</th><th className="th">Type</th><th className="th">Added by</th><th className="th">Progress</th><th className="th" /></tr></thead><tbody>
      {data.items.map((r: any) => <tr key={r.id} className="border-t border-[#F0ECFB]"><td className="td"><a href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold hover:text-brand-700">{r.kind === 'video' ? <PlayCircle className="h-4 w-4 text-red-500" /> : <FileText className="h-4 w-4 text-brand-500" />}{r.title}<ExternalLink className="h-3 w-3" /></a></td><td className="td">{r.topicArea}</td><td className="td">{r.technology}</td><td className="td"><Badge tone="blue">{r.level}</Badge></td><td className="td">{r.type}</td><td className="td">{r.addedBy}</td>
        <td className="td"><Select aria-label={`Progress for ${r.title}`} className="h-8 w-32" value={r.progress} onChange={(e) => prog(r, e.target.value)} options={[{ value: 'none', label: 'Not started' }, { value: 'in_progress', label: 'In progress' }, { value: 'completed', label: 'Completed' }]} /></td>
        <td className="td">{r.addedByUserId && <button aria-label="Delete resource" onClick={() => setDel(r)} className="text-ink-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>}</td></tr>)}</tbody></table></div>}
    {data && <div className="mt-3 flex items-center justify-between text-sm text-ink-500"><span>{data.total} resources</span><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>}
    <AddResource open={add} onClose={() => setAdd(false)} onDone={() => { void refetch(); onChanged(); }} facets={fa} />
    <ConfirmDialog open={!!del} danger onClose={() => setDel(null)} title="Delete resource?" confirmLabel="Delete" message={`"${del?.title}" will be removed.`} onConfirm={async () => { try { await api.del(`/prep/resources/${del.id}`); toast.success('Resource deleted'); setDel(null); await refetch(); } catch (e) { toast.error(errMsg(e)); } }} /></Card>;
}

function AddResource({ open, onClose, onDone, facets }: { open: boolean; onClose: () => void; onDone: () => void; facets?: any }) {
  const blank = { title: '', topicArea: '', technology: '', level: 'Beginner', type: 'Website', url: '', description: '' };
  const [f, setF] = useState(blank); const [file, setFile] = useState<File | undefined>(); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const ref = useRef<HTMLInputElement>(null);
  const submit = async () => {
    const e: Record<string, string> = {};
    if (!f.title.trim()) e.title = 'Title is required'; if (!f.topicArea.trim()) e.topicArea = 'Topic area is required'; if (!f.technology.trim()) e.technology = 'Technology is required';
    const needsFile = f.type === 'PDF' || f.type === 'Word (DOCX)';
    if (!needsFile && f.url && !/^https?:\/\//.test(f.url)) e.url = 'URL must start with http:// or https://';
    if (!needsFile && !f.url) e.url = 'Provide a link'; if (needsFile && !file) e.file = 'Upload a PDF/DOCX file';
    setErrs(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { await api.uploadFields('/prep/resources', { ...f, url: needsFile ? '' : f.url }, file); toast.success('Resource added'); setF(blank); setFile(undefined); onDone(); onClose(); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  const needsFile = f.type === 'PDF' || f.type === 'Word (DOCX)';
  return <Modal open={open} onClose={onClose} title="Add interview preparation resource" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={submit}>Add resource</Button></>}>
    <div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="Title" required error={errs.title}><Input value={f.title} invalid={!!errs.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
      <Field label="Topic area" required error={errs.topicArea}><Input list="topics" value={f.topicArea} invalid={!!errs.topicArea} onChange={(e) => setF({ ...f, topicArea: e.target.value })} /></Field><datalist id="topics">{(facets?.topics || []).map((t: string) => <option key={t} value={t} />)}</datalist>
      <Field label="Technology" required error={errs.technology}><Input list="techs" value={f.technology} invalid={!!errs.technology} onChange={(e) => setF({ ...f, technology: e.target.value })} /></Field><datalist id="techs">{(facets?.technologies || []).map((t: string) => <option key={t} value={t} />)}</datalist>
      <Field label="Level"><Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={['Beginner', 'Mid-level', 'Expert', 'All Levels']} /></Field><Field label="Type"><Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} options={['YouTube', 'PDF', 'Website', 'Word (DOCX)']} /></Field>
      {needsFile ? <div className="sm:col-span-2"><Field label="File (PDF / DOCX, max 5 MB)" error={errs.file}><input ref={ref} type="file" accept=".pdf,.doc,.docx" className="input" onChange={(e) => setFile(e.target.files?.[0])} /></Field></div> : <div className="sm:col-span-2"><Field label="Link" error={errs.url}><Input value={f.url} invalid={!!errs.url} placeholder="https://" onChange={(e) => setF({ ...f, url: e.target.value })} /></Field></div>}
      <div className="sm:col-span-2"><Field label="Description"><Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field></div></div></Modal>;
}
