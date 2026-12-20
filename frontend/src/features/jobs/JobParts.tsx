import { Bookmark, BookmarkCheck, Building2, CalendarClock, CheckCircle2, ExternalLink, MapPin, Star, Wand2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Field, PageLoader, Progress, Select, statusTone, CompanyLogo, ErrorState, scoreColor } from '@/components/ui/primitives';
import { Drawer, Modal } from '@/components/ui/overlays';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { fmtDate, salaryInrNote, salaryRange } from '@/utils/format';

export function ApplyModal({ job, open, onClose, onApplied }: { job: any; open: boolean; onClose: () => void; onApplied: () => void }) {
  const resumes = useApi<any[]>(() => api.get('/resumes'), [open], { enabled: open });
  const letters = useApi<any[]>(() => api.get('/cover-letters'), [open], { enabled: open });
  const [resumeId, setResumeId] = useState('');
  const [letterId, setLetterId] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await api.post('/applications', { jobId: job.id, resumeId: resumeId || resumes.data?.[0]?.id, coverLetterId: letterId || undefined, tailored: !!resumes.data?.find((r) => r.id === (resumeId || resumes.data?.[0]?.id))?.tailoredFor }); toast.success(`Applied to ${job.title} at ${job.company.name}`); onApplied(); onClose(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title={`Apply: ${job.title}`} subtitle={job.company.name} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={submit} disabled={!resumes.data?.length}>Submit application</Button></>}>
      <div className="space-y-4">
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-amber-200">Your application is recorded in AI Career Accelerator for tracking. It is not sent to the employer's external portal unless an integration is configured and you approve it.</p>
        <Field label="Resume to use">{resumes.loading ? <div className="skeleton h-10" /> : <Select value={resumeId || resumes.data?.[0]?.id || ''} onChange={(e) => setResumeId(e.target.value)} options={(resumes.data || []).map((r) => ({ value: r.id, label: `${r.title} · ATS ${r.atsScore}${r.tailoredFor ? ' · tailored' : ''}` }))} />}</Field>
        <Field label="Cover letter (optional)"><Select value={letterId} onChange={(e) => setLetterId(e.target.value)} placeholder="No cover letter" options={(letters.data || []).map((l) => ({ value: l.id, label: l.title }))} /></Field>
      </div>
    </Modal>
  );
}

export function JobDrawer({ jobId, onClose, onChanged }: { jobId: string | null; onClose: () => void; onChanged: () => void }) {
  const nav = useNavigate();
  const { data, error, loading, refetch } = useApi<any>(() => api.get(`/jobs/${jobId}`), [jobId], { enabled: !!jobId });
  const [apply, setApply] = useState(false);
  const [sched, setSched] = useState(false);
  const save = async () => { try { if (data.saved) await api.del(`/jobs/${jobId}/save`); else await api.post(`/jobs/${jobId}/save`); toast.success(data.saved ? 'Removed from saved jobs' : 'Job saved'); await refetch(); onChanged(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <Drawer open={!!jobId} onClose={onClose} title="Job details" width="max-w-2xl" footer={data && <>
        <Button variant="outline" onClick={save}>{data.saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{data.saved ? 'Saved' : 'Save job'}</Button>
        <Button variant="outline" onClick={() => nav(`/resume-builder?tab=tailor&jobId=${data.id}`)}><Wand2 className="h-4 w-4" />Review & Tailor</Button>
        <Button variant="outline" onClick={() => nav(`/resume-builder?tab=compare&jobId=${data.id}`)}>Compare resume</Button>
        {data.application ? (data.application.status === 'Withdrawn' ? <Button onClick={() => setApply(true)}>Re-apply</Button> : <Button variant="soft" onClick={() => setSched(true)}><CalendarClock className="h-4 w-4" />Schedule interview</Button>) : <Button onClick={() => setApply(true)}>Apply now</Button>}
      </>}>
        {loading && <PageLoader rows={2} />}
        {error && <ErrorState message={error} />}
        {data && (
          <div className="space-y-5">
            <div className="flex items-start gap-4"><CompanyLogo company={data.company} size={60} />
              <div className="flex-1"><h3 className="text-xl font-extrabold">{data.title}</h3><div className="text-sm font-medium text-ink-700">{data.company.name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-500"><span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{data.company.rating} ({data.company.reviews.toLocaleString()} reviews)</span><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{data.location.city}, {data.location.country}</span><span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{data.company.industry}</span></div></div>
              <div className="text-center"><div className="text-2xl font-extrabold text-emerald-600">{data.matchScore}%</div><div className="text-[10px] font-semibold text-ink-500">MATCH</div></div></div>
            {data.application && <div className="flex items-center gap-2 rounded-lg bg-brand-50 p-3 text-sm"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Application status: <Badge tone={statusTone(data.application.status)}>{data.application.status}</Badge><span className="text-xs text-ink-500">on {fmtDate(data.application.appliedAt)} · {data.application.appliedVia === 'auto' ? 'Auto applied' : 'Manual'}</span></div>}
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#ECE8FB] p-4 text-sm sm:grid-cols-4">
              <div><dt className="text-xs text-ink-500">Salary</dt><dd className="font-semibold">{salaryRange(data.salary)}</dd><dd className="text-[11px] text-ink-400">{salaryInrNote(data.salary)}</dd></div>
              <div><dt className="text-xs text-ink-500">Type</dt><dd className="font-semibold">{data.type}</dd></div><div><dt className="text-xs text-ink-500">Work mode</dt><dd className="font-semibold">{data.workMode}</dd></div><div><dt className="text-xs text-ink-500">Experience</dt><dd className="font-semibold">{data.experience}</dd></div>
              <div><dt className="text-xs text-ink-500">Posted</dt><dd className="font-semibold">{fmtDate(data.postedAt)}</dd></div><div><dt className="text-xs text-ink-500">Apply by</dt><dd className="font-semibold">{fmtDate(data.deadline)}</dd></div><div><dt className="text-xs text-ink-500">Openings</dt><dd className="font-semibold">{data.openings}</dd></div><div><dt className="text-xs text-ink-500">Applicants</dt><dd className="font-semibold">{data.applicants}</dd></div>
            </dl>
            <section><h4 className="mb-2 font-bold">Your skill match</h4><Progress value={data.matchScore} color={scoreColor(data.matchScore)} className="mb-3" />
              <div className="flex flex-wrap gap-2">{data.skillMatch.map((s: any) => <span key={s.name} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${s.have ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-50 text-slate-500 ring-slate-200'}`}>{s.have ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}{s.name}</span>)}</div></section>
            <section><h4 className="mb-1 font-bold">About the role</h4><p className="text-sm text-ink-700">{data.description}</p></section>
            <section><h4 className="mb-1 font-bold">Responsibilities</h4><ul className="list-disc space-y-1 pl-5 text-sm text-ink-700">{data.responsibilities.map((r: string) => <li key={r}>{r}</li>)}</ul></section>
            <section><h4 className="mb-1 font-bold">Requirements</h4><ul className="list-disc space-y-1 pl-5 text-sm text-ink-700">{data.requirements.map((r: string) => <li key={r}>{r}</li>)}</ul></section>
            <section><h4 className="mb-1 font-bold">Benefits</h4><div className="flex flex-wrap gap-2">{data.benefits.map((b: string) => <span key={b} className="chip">{b}</span>)}</div></section>
            {data.similar.length > 0 && <section><h4 className="mb-2 font-bold">Similar jobs</h4><ul className="space-y-2">{data.similar.map((j: any) => <li key={j.id}><button onClick={() => { onClose(); setTimeout(() => nav(`/jobs?job=${j.id}`), 0); }} className="flex w-full items-center gap-3 rounded-xl border border-[#ECE8FB] p-3 text-left hover:bg-brand-50"><CompanyLogo company={j.company} size={36} /><span className="flex-1"><span className="block text-sm font-semibold">{j.title}</span><span className="text-xs text-ink-500">{j.company.name} · {j.location.city}</span></span><Badge tone="green">{j.matchScore}%</Badge><ExternalLink className="h-4 w-4 text-ink-400" /></button></li>)}</ul></section>}
          </div>)}
      </Drawer>
      {data && <ApplyModal job={data} open={apply} onClose={() => setApply(false)} onApplied={() => { void refetch(); onChanged(); }} />}
      {data?.application && <ScheduleInterviewModal appId={data.application.id} title={`${data.title} – ${data.company.name}`} open={sched} onClose={() => setSched(false)} onDone={() => { void refetch(); onChanged(); }} />}
    </>
  );
}

export function ScheduleInterviewModal({ appId, title, open, onClose, onDone }: { appId: string; title: string; open: boolean; onClose: () => void; onDone: () => void }) {
  const nav = useNavigate();
  const def = (() => { const d = new Date(Date.now() + 2 * 86400000); d.setHours(11, 0, 0, 0); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); })();
  const [f, setF] = useState({ title: '', start: def, duration: '60', location: 'Google Meet', link: '', notes: '', reminderMinutes: '30' });
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const start = new Date(f.start);
    if (Number.isNaN(start.getTime())) return toast.error('Choose a valid start time');
    setBusy(true);
    try { await api.post(`/applications/${appId}/schedule-interview`, { title: f.title || undefined, start: start.toISOString(), end: new Date(start.getTime() + Number(f.duration) * 60000).toISOString(), location: f.location, link: f.link || undefined, notes: f.notes || undefined, reminderMinutes: Number(f.reminderMinutes) }); toast.success('Interview scheduled and added to your calendar'); onDone(); onClose(); nav('/calendar'); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Schedule interview" subtitle={title} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={submit}>Schedule</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Title (optional)"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Technical Round 1" /></Field></div>
        <Field label="Start" required><input className="input" type="datetime-local" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
        <Field label="Duration"><Select value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })} options={[{ value: '30', label: '30 minutes' }, { value: '45', label: '45 minutes' }, { value: '60', label: '1 hour' }, { value: '90', label: '1.5 hours' }]} /></Field>
        <Field label="Location"><input className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
        <Field label="Reminder"><Select value={f.reminderMinutes} onChange={(e) => setF({ ...f, reminderMinutes: e.target.value })} options={[{ value: '0', label: 'None' }, { value: '15', label: '15 minutes before' }, { value: '30', label: '30 minutes before' }, { value: '60', label: '1 hour before' }, { value: '1440', label: '1 day before' }]} /></Field>
        <div className="sm:col-span-2"><Field label="Meeting link"><input className="input" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" /></Field></div>
        <div className="sm:col-span-2"><Field label="Notes"><textarea className="input" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field></div>
      </div>
    </Modal>
  );
}
