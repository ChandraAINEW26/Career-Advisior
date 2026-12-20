import { Download, FileText, GripVertical, Plus, Printer, Sparkles, Star, Trash2, Upload, Wand2, CheckCircle2, XCircle, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ResumePreview from '@/features/resume/ResumePreview';
import { AiBadge, Badge, Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, PageLoader, Progress, ScoreRing, SectionTitle, Select, Tabs, Textarea, scoreColor } from '@/components/ui/primitives';
import { ConfirmDialog, Modal } from '@/components/ui/overlays';
import { useApi } from '@/hooks/useApi';
import { api, errMsg, tokenStore } from "@/services/api";
import { toast } from '@/store/ui';
import { fmtDate } from '@/utils/format';

const uid = () => Math.random().toString(36).slice(2, 8);
type TabId = 'my' | 'tailor' | 'compare';

export default function ResumeBuilder() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') || 'my') as TabId;
  const resumes = useApi<any[]>(() => api.get('/resumes'));
  const [rid, setRid] = useState<string>('');
  useEffect(() => { if (resumes.data?.length && !resumes.data.find((r) => r.id === rid)) setRid((resumes.data.find((r) => r.isPrimary) || resumes.data[0]).id); }, [resumes.data, rid]);
  const setTab = (t: TabId) => { const n = new URLSearchParams(sp); n.set('tab', t); setSp(n); };
  if (resumes.error) return <ErrorState message={resumes.error} onRetry={resumes.reload} />;
  if (resumes.loading && !resumes.data) return <PageLoader />;
  return (
    <div>
      <PageHeader title="Resume Builder" sub="Build, tailor and compare your resume against job descriptions with AI assistance." />
      <Tabs tabs={[{ id: 'my', label: 'My Resume' }, { id: 'tailor', label: 'Tailor Resume' }, { id: 'compare', label: 'Compare with JD' }]} value={tab} onChange={setTab} className="mb-4" />
      {!resumes.data?.length ? <Card><EmptyState title="No resume yet" text="Create one from your profile to get started." action={<Button onClick={async () => { await api.post('/resumes', { fromProfile: true }); await resumes.refetch(); }}>Create from profile</Button>} /></Card> : <>
        {tab === 'my' && <MyResume list={resumes.data} rid={rid} setRid={setRid} refresh={resumes.refetch} />}
        {tab === 'tailor' && <Tailor list={resumes.data} rid={rid} setRid={setRid} refresh={resumes.refetch} setTab={setTab} />}
        {tab === 'compare' && <Compare list={resumes.data} rid={rid} setRid={setRid} />}
      </>}
    </div>
  );
}

function ResumePicker({ list, rid, setRid }: { list: any[]; rid: string; setRid: (s: string) => void }) {
  return <Select aria-label="Select resume" className="h-9 w-72" value={rid} onChange={(e) => setRid(e.target.value)} options={list.map((r) => ({ value: r.id, label: `${r.title}${r.isPrimary ? ' ★' : ''}` }))} />;
}

/* ---------------- My Resume ---------------- */
function MyResume({ list, rid, setRid, refresh }: { list: any[]; rid: string; setRid: (s: string) => void; refresh: () => Promise<unknown> }) {
  const { data, loading, error, reload, setData } = useApi<any>(() => api.get(`/resumes/${rid}`), [rid], { enabled: !!rid });
  const [r, setR] = useState<any>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ats, setAts] = useState<any>(null);
  const [aiMeta, setAiMeta] = useState<any>(null);
  const [del, setDel] = useState(false);
  const [bul, setBul] = useState<any[] | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const nav = useNavigate();
  useEffect(() => { if (data) { setR(structuredClone(data)); setDirty(false); setAts(null); } }, [data]);
  useEffect(() => { if (rid) api.post(`/resumes/${rid}/analyze`, {}).then(setAts).catch(() => undefined); }, [rid, data?.updatedAt]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !r) return <PageLoader />;
  const S = r.sections;
  const setS = (k: string, v: any) => { setR({ ...r, sections: { ...S, [k]: v } }); setDirty(true); };
  const setP = (k: string, v: string) => setS('personal', { ...S.personal, [k]: v });
  const updList = (k: string, i: number, patch: object) => setS(k, S[k].map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)));
  const save = async () => {
    if (!S.personal.fullName?.trim()) return toast.error('Full name is required');
    if (S.personal.email && !/^\S+@\S+\.\S+$/.test(S.personal.email)) return toast.error('Enter a valid email address');
    setBusy(true);
    try { const u = await api.put(`/resumes/${rid}`, { title: r.title, targetRole: r.targetRole, template: r.template, sectionOrder: r.sectionOrder, sections: S }); setData(u); setDirty(false); toast.success('Resume saved'); await refresh(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const ai = async (kind: 'summary' | 'bullets') => {
    try {
      if (kind === 'summary') { const x = await api.post(`/resumes/${rid}/ai/summary`, { role: r.targetRole }); setAiMeta(x.meta); setS('summary', x.data); toast.success('Summary generated – review and save'); }
      else { const all = S.experience.flatMap((e: any) => e.bullets).concat(S.projects.map((p: any) => p.description)).filter((b: string) => b.length > 2).slice(0, 8); const x = await api.post(`/resumes/${rid}/ai/bullets`, { bullets: all }); setAiMeta(x.meta); setBul(x.data); }
    } catch (e) { toast.error(errMsg(e)); }
  };
  const applyBullets = () => { if (!bul) return; const map = new Map(bul.map((b) => [b.original, b.improved])); setS('experience', S.experience.map((e: any) => ({ ...e, bullets: e.bullets.map((b: string) => map.get(b) || b) }))); setBul(null); toast.success('Improved bullets applied – remember to save'); };
  const upload = async (f?: File) => { if (!f) return; try { const x = await api.upload('/resumes/upload', f); toast.success(`Uploaded ${f.name} (parsing is simulated using your profile)`); await refresh(); setRid(x.id); } catch (e) { toast.error(errMsg(e)); } };
  const exportAs = async (fmt: string) => { try { const res = await fetch(`/api/resumes/${rid}/export?format=${fmt}`, { headers: { Authorization: `Bearer ${tokenStore.get()}` } }); if (!res.ok) throw new Error('Export failed'); const b = await res.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${r.title}.${fmt}`; a.click(); URL.revokeObjectURL(a.href); } catch (e) { toast.error(errMsg(e)); } };
  const move = (i: number, d: number) => { const o = [...r.sectionOrder]; const j = i + d; if (j < 1 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setR({ ...r, sectionOrder: o }); setDirty(true); };
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center gap-2 p-3">
          <ResumePicker list={list} rid={rid} setRid={setRid} />
          <Button size="sm" variant="outline" onClick={async () => { const x = await api.post(`/resumes/${rid}/duplicate`); toast.success('Resume duplicated'); await refresh(); setRid(x.id); }}><Copy className="h-3.5 w-3.5" />Duplicate</Button>
          {!r.isPrimary && <Button size="sm" variant="outline" onClick={async () => { await api.post(`/resumes/${rid}/primary`); toast.success('Set as primary resume'); await refresh(); reload(); }}><Star className="h-3.5 w-3.5" />Make primary</Button>}
          <Button size="sm" variant="outline" onClick={() => file.current?.click()}><Upload className="h-3.5 w-3.5" />Upload</Button><input ref={file} type="file" hidden accept=".pdf,.doc,.docx,.txt" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
          {list.length > 1 && <Button size="sm" variant="ghost" onClick={() => setDel(true)}><Trash2 className="h-3.5 w-3.5" />Delete</Button>}
          <div className="ml-auto flex gap-2"><Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" />Print / PDF</Button><Button size="sm" variant="outline" onClick={() => exportAs('txt')}><Download className="h-3.5 w-3.5" />TXT</Button><Button loading={busy} size="sm" disabled={!dirty} onClick={save}>{dirty ? 'Save changes' : 'Saved'}</Button></div>
        </Card>
        <Card className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-3"><Field label="Resume name"><Input value={r.title} onChange={(e) => { setR({ ...r, title: e.target.value }); setDirty(true); }} /></Field><Field label="Target role"><Input value={r.targetRole || ''} onChange={(e) => { setR({ ...r, targetRole: e.target.value }); setDirty(true); }} /></Field><Field label="Template"><Select value={r.template} onChange={(e) => { setR({ ...r, template: e.target.value }); setDirty(true); }} options={['modern', 'classic', 'minimal']} /></Field></div>
          <SectionTitle title="Personal details" />
          <div className="grid gap-3 sm:grid-cols-2">{(['fullName', 'headline', 'email', 'phone', 'location', 'linkedin', 'github', 'portfolio'] as const).map((k) => <Field key={k} label={k === 'fullName' ? 'Full name' : k[0].toUpperCase() + k.slice(1)}><Input value={S.personal[k] || ''} onChange={(e) => setP(k, e.target.value)} /></Field>)}</div>
          <div><div className="mb-1 flex items-center justify-between"><SectionTitle title="Professional summary" /><Button size="sm" variant="soft" onClick={() => ai('summary')}><Sparkles className="h-3.5 w-3.5" />Generate with AI</Button></div><Textarea rows={4} value={S.summary} onChange={(e) => setS('summary', e.target.value)} /><div className="mt-1 text-right text-[11px] text-ink-400">{S.summary.length} chars</div></div>
          <div><SectionTitle title="Key skills" /><div className="flex flex-wrap gap-1.5">{S.skills.map((s: string, i: number) => <span key={s + i} className="chip">{s}<button aria-label={`Remove ${s}`} className="ml-1" onClick={() => setS('skills', S.skills.filter((_: string, j: number) => j !== i))}>×</button></span>)}</div>
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const el = (e.currentTarget.elements.namedItem('sk') as HTMLInputElement); const v = el.value.trim(); if (v && !S.skills.includes(v)) setS('skills', [...S.skills, v]); el.value = ''; }}><Input name="sk" aria-label="Add skill" placeholder="Add a skill and press Enter" /><Button type="submit" variant="outline">Add</Button></form></div>
          <Repeater title="Work experience" items={S.experience} onAdd={() => setS('experience', [...S.experience, { id: uid(), title: '', company: '', location: '', start: '', end: '', current: false, bullets: [''] }])} onDel={(i) => setS('experience', S.experience.filter((_: any, j: number) => j !== i))}
            render={(e: any, i: number) => <div className="grid gap-2 sm:grid-cols-2"><Input aria-label="Title" placeholder="Title" value={e.title} onChange={(x) => updList('experience', i, { title: x.target.value })} /><Input aria-label="Company" placeholder="Company" value={e.company} onChange={(x) => updList('experience', i, { company: x.target.value })} /><Input aria-label="Start" placeholder="Start" value={e.start} onChange={(x) => updList('experience', i, { start: x.target.value })} /><Input aria-label="End" placeholder="End" value={e.end} onChange={(x) => updList('experience', i, { end: x.target.value })} /><div className="sm:col-span-2"><Textarea aria-label="Bullets" rows={3} placeholder="One achievement per line" value={e.bullets.join('\n')} onChange={(x) => updList('experience', i, { bullets: x.target.value.split('\n') })} /></div></div>} extra={<Button size="sm" variant="soft" onClick={() => ai('bullets')}><Wand2 className="h-3.5 w-3.5" />Improve bullets with AI</Button>} />
          <Repeater title="Education" items={S.education} onAdd={() => setS('education', [...S.education, { id: uid(), degree: '', institution: '', start: '', end: '', grade: '' }])} onDel={(i) => setS('education', S.education.filter((_: any, j: number) => j !== i))}
            render={(e: any, i: number) => <div className="grid gap-2 sm:grid-cols-2">{(['degree', 'institution', 'start', 'end', 'grade'] as const).map((k) => <Input key={k} aria-label={k} placeholder={k} value={e[k]} onChange={(x) => updList('education', i, { [k]: x.target.value })} />)}</div>} />
          <Repeater title="Projects" items={S.projects} onAdd={() => setS('projects', [...S.projects, { id: uid(), name: '', description: '', tech: [], link: '' }])} onDel={(i) => setS('projects', S.projects.filter((_: any, j: number) => j !== i))}
            render={(e: any, i: number) => <div className="grid gap-2"><Input aria-label="Project name" placeholder="Project name" value={e.name} onChange={(x) => updList('projects', i, { name: x.target.value })} /><Input aria-label="Tech stack" placeholder="Tech (comma separated)" value={e.tech.join(', ')} onChange={(x) => updList('projects', i, { tech: x.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /><Textarea aria-label="Description" rows={2} placeholder="Description" value={e.description} onChange={(x) => updList('projects', i, { description: x.target.value })} /></div>} />
          <Repeater title="Certifications" items={S.certifications} onAdd={() => setS('certifications', [...S.certifications, { id: uid(), name: '', issuer: '', year: '' }])} onDel={(i) => setS('certifications', S.certifications.filter((_: any, j: number) => j !== i))}
            render={(e: any, i: number) => <div className="grid gap-2 sm:grid-cols-3">{(['name', 'issuer', 'year'] as const).map((k) => <Input key={k} aria-label={k} placeholder={k} value={e[k]} onChange={(x) => updList('certifications', i, { [k]: x.target.value })} />)}</div>} />
          <div><SectionTitle title="Section order" sub="Controls how sections appear in the preview and export." /><ol className="space-y-1">{r.sectionOrder.map((s: string, i: number) => i === 0 ? null : <li key={s} className="flex items-center gap-2 rounded-lg border border-[#ECE8FB] px-3 py-1.5 text-sm"><GripVertical className="h-4 w-4 text-ink-300" /><span className="flex-1">{s}</span><button aria-label={`Move ${s} up`} className="px-1 text-ink-500 hover:text-brand-700" onClick={() => move(i, -1)}>↑</button><button aria-label={`Move ${s} down`} className="px-1 text-ink-500 hover:text-brand-700" onClick={() => move(i, 1)}>↓</button></li>)}</ol></div>
        </Card>
      </div>
      <div className="space-y-4 xl:sticky xl:top-20 xl:self-start">
        <Card className="flex items-center gap-5 p-4">{ats ? <><ScoreRing value={ats.score} size={96} label={`${ats.score}`} sub="ATS" /><div className="flex-1 text-sm"><div className="flex items-center gap-2 font-bold">ATS score <Badge tone={ats.score >= 85 ? 'green' : 'yellow'}>{ats.grade}</Badge><AiBadge meta={ats.meta} /></div><div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">{Object.entries(ats.breakdown).map(([k, v]: any) => <div key={k}><div className="flex justify-between text-[11px] capitalize"><span>{k}</span><span>{v}</span></div><Progress value={v} color={scoreColor(v)} className="h-1.5" /></div>)}</div></div></> : <div className="skeleton h-24 w-full" />}</Card>
        {ats?.suggestions?.length > 0 && <Card className="p-4"><h4 className="mb-2 text-sm font-bold">Suggestions to improve</h4><ul className="space-y-1 text-xs text-ink-600">{ats.suggestions.slice(0, 4).map((s: any, i: number) => <li key={i} className="flex gap-2"><Badge tone="green">+{s.impact}</Badge>{s.text}</li>)}</ul></Card>}
        {aiMeta && <AiBadge meta={aiMeta} />}
        <div className="overflow-auto rounded-xl bg-brand-50 p-3"><ResumePreview sections={S} order={r.sectionOrder} template={r.template} /></div>
        <p className="text-center text-[11px] text-ink-400">Updated {fmtDate(r.updatedAt)} · use Print / PDF → "Save as PDF" to export a PDF</p>
      </div>
      <Modal open={!!bul} onClose={() => setBul(null)} size="lg" title="AI-improved bullet points" subtitle="Review the suggestions before applying" footer={<><Button variant="outline" onClick={() => setBul(null)}>Discard</Button><Button onClick={applyBullets}>Apply all</Button></>}>
        <ul className="space-y-3">{bul?.map((b, i) => <li key={i} className="rounded-lg border border-[#ECE8FB] p-3 text-sm"><div className="text-ink-500 line-through">{b.original}</div><div className="mt-1 font-medium text-emerald-700">{b.improved}</div></li>)}</ul>
      </Modal>
      <ConfirmDialog open={del} danger onClose={() => setDel(false)} title="Delete resume?" confirmLabel="Delete" message={`"${r.title}" will be permanently deleted.`} onConfirm={async () => { try { await api.del(`/resumes/${rid}`); toast.success('Resume deleted'); setDel(false); await refresh(); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}
function Repeater({ title, items, onAdd, onDel, render, extra }: { title: string; items: any[]; onAdd: () => void; onDel: (i: number) => void; render: (it: any, i: number) => React.ReactNode; extra?: React.ReactNode }) {
  return <div><div className="mb-2 flex items-center justify-between"><SectionTitle title={title} /><div className="flex gap-2">{extra}<Button size="sm" variant="outline" onClick={onAdd}><Plus className="h-3.5 w-3.5" />Add</Button></div></div>
    {!items.length && <p className="text-xs text-ink-400">No entries.</p>}<ul className="space-y-3">{items.map((it, i) => <li key={it.id || i} className="relative rounded-xl border border-[#ECE8FB] p-3 pr-9">{render(it, i)}<button aria-label={`Remove ${title} ${i + 1}`} onClick={() => onDel(i)} className="absolute right-2 top-2 text-ink-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button></li>)}</ul></div>;
}

/* ---------------- shared JD input ---------------- */
function JdInput({ jobId, setJobId, jd, setJd }: { jobId: string; setJobId: (s: string) => void; jd: string; setJd: (s: string) => void }) {
  const jobs = useApi<any>(() => api.get('/jobs', { tab: 'foryou', pageSize: 50, sort: 'match' }));
  return <Card className="space-y-3 p-4"><Field label="Pick a job from your recommendations"><Select value={jobId} onChange={(e) => { setJobId(e.target.value); if (e.target.value) setJd(''); }} placeholder="— or paste a job description below —" options={(jobs.data?.items || []).map((j: any) => ({ value: j.id, label: `${j.title} · ${j.company.name} (${j.matchScore}%)` }))} /></Field>
    <Field label="Job description" hint="Paste any job description text (max 12,000 characters)"><Textarea rows={6} value={jd} maxLength={12000} onChange={(e) => { setJd(e.target.value); if (e.target.value) setJobId(''); }} placeholder="Paste the job description here…" /></Field></Card>;
}
function useJdState() { const [sp] = useSearchParams(); return useState(sp.get('jobId') || ''); }

/* ---------------- Tailor ---------------- */
function Tailor({ list, rid, setRid, refresh, setTab }: { list: any[]; rid: string; setRid: (s: string) => void; refresh: () => Promise<unknown>; setTab: (t: TabId) => void }) {
  const [jobId, setJobId] = useJdState(); const [jd, setJd] = useState('');
  const [cmp, setCmp] = useState<any>(null); const [busy, setBusy] = useState(false); const [res, setRes] = useState<any>(null); const [pick, setPick] = useState<string[]>([]);
  const nav = useNavigate();
  const ready = !!jobId || jd.trim().length > 30;
  const body = jobId ? { jobId } : { jdText: jd };
  const analyze = async () => { setBusy(true); setRes(null); try { const c = await api.post(`/resumes/${rid}/compare`, body); setCmp(c); setPick(c.missing); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const tailor = async () => { setBusy(true); try { const x = await api.post(`/resumes/${rid}/tailor`, { ...body, keywords: pick, regenerateSummary: true }); setRes(x); await refresh(); toast.success('Tailored resume created'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  useEffect(() => { if (jobId && rid) void analyze();   }, [jobId, rid]);
  return <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
    <div className="space-y-4"><Card className="flex items-center gap-3 p-3"><span className="text-sm font-semibold">Base resume</span><ResumePicker list={list} rid={rid} setRid={setRid} /></Card><JdInput jobId={jobId} setJobId={setJobId} jd={jd} setJd={setJd} />
      <Button disabled={!ready} loading={busy && !res} onClick={analyze}><Sparkles className="h-4 w-4" />Analyse & suggest tailoring</Button></div>
    <div>{!cmp ? <Card><EmptyState title="Tailor your resume in one click" text="Choose a job or paste a description. We'll find missing keywords, add them truthfully to your skills and rewrite the summary – saved as a separate copy so your original stays untouched." /></Card> : <Card className="space-y-4 p-5">
      <div className="flex items-center gap-4"><ScoreRing value={cmp.matchScore} size={90} label={`${cmp.matchScore}%`} sub="match" /><div><div className="font-bold">{cmp.jdTitle}</div><Badge tone={cmp.matchScore >= 80 ? 'green' : 'yellow'}>{cmp.label}</Badge><div className="mt-1"><AiBadge meta={cmp.meta} /></div></div></div>
      <div><h4 className="mb-1 text-sm font-bold">Missing keywords – select the ones you genuinely have</h4><div className="flex flex-wrap gap-2">{cmp.missing.map((k: string) => <button key={k} aria-pressed={pick.includes(k)} onClick={() => setPick(pick.includes(k) ? pick.filter((x) => x !== k) : [...pick, k])} className={`rounded-full border px-3 py-1 text-xs font-semibold ${pick.includes(k) ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#DDD6F7]'}`}>{k}</button>)}{!cmp.missing.length && <span className="text-sm text-emerald-700">Great – no keywords missing.</span>}</div></div>
      <ul className="space-y-1 text-xs text-ink-600">{cmp.suggestions.slice(0, 4).map((s: any, i: number) => <li key={i}>• {s.text}</li>)}</ul>
      <Button loading={busy} onClick={tailor}><Wand2 className="h-4 w-4" />Create tailored resume</Button>
      {res && <div className="rounded-xl bg-emerald-50 p-4 text-sm ring-1 ring-emerald-200"><div className="font-bold text-emerald-800">Tailored resume created: {res.resume.title}</div><div>Match score {res.before}% → <b>{res.after}%</b> · added {res.addedKeywords.length} keyword(s)</div><div className="mt-2 flex gap-2"><Button size="sm" onClick={() => { setRid(res.resume.id); setTab('my'); }}>Open & edit</Button>{jobId && <Button size="sm" variant="outline" onClick={() => nav(`/jobs?job=${jobId}`)}>Back to job</Button>}</div></div>}</Card>}</div>
  </div>;
}

/* ---------------- Compare ---------------- */
function Compare({ list, rid, setRid }: { list: any[]; rid: string; setRid: (s: string) => void }) {
  const [jobId, setJobId] = useJdState(); const [jd, setJd] = useState('');
  const [res, setRes] = useState<any>(null); const [busy, setBusy] = useState(false); const [cl, setCl] = useState<any>(null);
  const nav = useNavigate();
  const ready = !!jobId || jd.trim().length > 30;
  const run = async () => { setBusy(true); try { setRes(await api.post(`/resumes/${rid}/compare`, jobId ? { jobId } : { jdText: jd })); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  useEffect(() => { if (jobId && rid) void run();   }, [jobId, rid]);
  const letter = async () => { try { setCl(await api.post(`/resumes/${rid}/ai/cover-letter`, { jobId: jobId || undefined })); } catch (e) { toast.error(errMsg(e)); } };
  return <div className="grid gap-5 lg:grid-cols-2">
    <div className="space-y-4"><Card className="flex items-center gap-3 p-3"><span className="text-sm font-semibold">Resume</span><ResumePicker list={list} rid={rid} setRid={setRid} /></Card><JdInput jobId={jobId} setJobId={setJobId} jd={jd} setJd={setJd} /><Button disabled={!ready} loading={busy} onClick={run}>Compare with JD</Button></div>
    <div>{!res ? <Card><EmptyState title="See how well you match" text="We score your skills, experience, responsibilities, education and keywords against the job description." /></Card> : <Card className="space-y-5 p-5">
      <div className="flex items-center gap-4"><ScoreRing value={res.matchScore} size={100} label={`${res.matchScore}%`} sub={res.label} /><div className="flex-1 space-y-1">{Object.entries(res.breakdown).map(([k, v]: any) => <div key={k}><div className="flex justify-between text-xs capitalize"><span>{k}</span><span>{v}%</span></div><Progress value={v} color={scoreColor(v)} className="h-1.5" /></div>)}</div></div>
      <AiBadge meta={res.meta} />
      <div className="grid gap-4 sm:grid-cols-2"><div><h4 className="mb-1 flex items-center gap-1 text-sm font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" />Matched ({res.matched.length}/{res.keywordTotal})</h4><div className="flex flex-wrap gap-1.5">{res.matched.map((k: string) => <Badge key={k} tone="green">{k}</Badge>)}</div></div><div><h4 className="mb-1 flex items-center gap-1 text-sm font-bold text-red-700"><XCircle className="h-4 w-4" />Missing ({res.missing.length})</h4><div className="flex flex-wrap gap-1.5">{res.missing.map((k: string) => <Badge key={k} tone="red">{k}</Badge>)}</div></div></div>
      <ul className="space-y-1 text-sm text-ink-700">{res.suggestions.map((s: any, i: number) => <li key={i} className="flex gap-2"><Badge tone="green">+{s.impact}</Badge>{s.text}</li>)}</ul>
      <div className="flex flex-wrap gap-2"><Button onClick={() => nav(`/resume-builder?tab=tailor${jobId ? `&jobId=${jobId}` : ''}`)}><Wand2 className="h-4 w-4" />Tailor resume</Button><Button variant="outline" onClick={letter}><FileText className="h-4 w-4" />Generate cover letter</Button>{res.missing.length > 0 && <Button variant="ghost" onClick={() => nav(`/learning`)}>Close skill gaps</Button>}</div>
      {res.similarJobs?.length > 0 && <div><h4 className="mb-1 text-sm font-bold">Similar jobs</h4><ul className="space-y-1 text-sm">{res.similarJobs.map((j: any) => <li key={j.id}><button className="link" onClick={() => nav(`/jobs?job=${j.id}`)}>{j.title} · {j.company.name}</button></li>)}</ul></div>}</Card>}</div>
    <Modal open={!!cl} onClose={() => setCl(null)} size="lg" title="Cover letter draft" footer={<><Button variant="outline" onClick={() => { void navigator.clipboard.writeText(cl.content); toast.success('Copied to clipboard'); }}>Copy</Button><Button onClick={async () => { await api.post('/cover-letters', { title: `Cover letter – ${res?.jdTitle || 'Job'}`, content: cl.content, resumeId: rid, jobId: jobId || undefined }); toast.success('Cover letter saved'); setCl(null); }}>Save</Button></>}>
      {cl && <><AiBadge meta={cl.meta} className="mb-2" /><Textarea rows={14} value={cl.content} onChange={(e) => setCl({ ...cl, content: e.target.value })} /></>}</Modal>
  </div>;
}
