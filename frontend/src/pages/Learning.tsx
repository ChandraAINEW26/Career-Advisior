import { BookOpen, CheckCircle2, ExternalLink, GraduationCap, Target } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '@/components/ui/overlays';
import { AiBadge, Badge, Button, Card, ErrorState, PageHeader, PageLoader, ScoreRing, SectionTitle, Select } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';

export default function Learning() {
  const [role, setRole] = useState(''); const [opening, setOpening] = useState(''); const [guide, setGuide] = useState<any>(null); const [adding, setAdding] = useState(false);
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/learning', { role }), [role]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !data) return <PageLoader />;
  const setProgress = async (id: string, status: string) => { try { await api.put(`/prep/resources/${id}/progress`, { status }); toast.success(status === 'completed' ? 'Marked as completed' : 'Progress updated'); await refetch(); } catch (e) { toast.error(errMsg(e)); } };
  const open = async (skill: string) => { if (opening) return; setOpening(skill); try { setGuide(await api.post('/learning/guide', { skill, role: data.role })); } catch (e) { toast.error(errMsg(e)); } finally { setOpening(''); } };
  const learned = async () => { setAdding(true); try { await api.post('/learning/skills', { skill: guide.skill, level: 3 }); toast.success(`${guide.skill} added to your profile`); setGuide(null); await refetch(); } catch (e) { toast.error(errMsg(e)); } finally { setAdding(false); } };
  return (
    <div>
      <PageHeader icon={<GraduationCap className="h-6 w-6" />} title="Learning & Upskilling" sub={`Your personalised skill-gap analysis and roadmap for ${data.role}.`} actions={<div className="flex flex-wrap gap-2"><Select aria-label="Role" className="w-52" value={data.role} onChange={(e) => setRole(e.target.value)} options={[...new Set([data.role, ...data.roles])] as string[]} /><Link to="/career-coach?ask=Build%20me%20a%20learning%20plan%20to%20close%20my%20skill%20gaps"><Button variant="outline">Ask AI Career Coach</Button></Link></div>} />
      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="flex flex-col items-center p-5"><ScoreRing value={data.readiness} label={`${data.readiness}%`} sub="Role readiness" /><p className="mt-2 text-center text-xs text-ink-500">Calculated from your skills versus the {data.role} requirements.</p></Card>
        <Card className="p-5"><SectionTitle icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} title="Skills you have" /><div className="flex flex-wrap gap-2">{data.matched.map((s: string) => <Badge key={s} tone="green">{s}</Badge>)}</div></Card>
        <Card className="p-5"><SectionTitle icon={<Target className="h-4 w-4 text-amber-600" />} title="Skill gaps to close" /><div className="flex flex-wrap gap-2">{data.missing.map((s: any) => <button key={s.name} disabled={!!opening} aria-label={`Study guide for ${s.name}`} onClick={() => open(s.name)} className="rounded-full hover:ring-2 hover:ring-brand-300 disabled:opacity-60"><Badge tone={s.importance === 'high' ? 'red' : 'yellow'}>{opening === s.name ? 'Opening…' : `${s.name} · ${s.importance}`}</Badge></button>)}{!data.missing.length && <span className="text-sm text-ink-500">No gaps detected 🎉</span>}</div>{data.missing.length > 0 && <p className="mt-3 text-xs text-ink-500">Select a skill to open its study guide.</p>}</Card>
      </div>
      <Card className="mb-5 p-5"><SectionTitle title={`${data.roadmap.role} roadmap`} sub={`${data.roadmap.description} · Avg salary ${data.roadmap.avgSalary}`} />
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{data.roadmap.stages.map((st: any, i: number) => <li key={st.title} className="rounded-xl border border-[#ECE8FB] p-4"><div className="mb-1 flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span><b>{st.title}</b></div><div className="mb-2 text-xs text-ink-500">{st.duration}</div><div className="mb-2 flex flex-wrap gap-1">{st.skills.map((s: string) => <span key={s} className="chip">{s}</span>)}</div><ul className="list-disc pl-4 text-xs text-ink-600">{st.milestones.map((m: string) => <li key={m}>{m}</li>)}</ul></li>)}</ol>
      </Card>
      <Card className="mb-5 p-5"><SectionTitle icon={<BookOpen className="h-4 w-4" />} title="Recommended for you" sub={`${data.completedCount} completed`} />
        <ul className="grid gap-3 md:grid-cols-2">{data.recommended.map((r: any) => <li key={r.id} className="flex items-start gap-3 rounded-xl border border-[#ECE8FB] p-3"><div className="min-w-0 flex-1"><a href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm font-semibold hover:text-brand-700">{r.title}<ExternalLink className="h-3 w-3" /></a><div className="mt-1 flex flex-wrap gap-1.5 text-xs"><Badge tone="purple">{r.technology}</Badge><Badge tone="blue">{r.level}</Badge><Badge tone="gray">{r.type}</Badge><span className="text-ink-500">{r.durationMin} min</span></div></div>
          {r.progress === 'completed' ? <Badge tone="green">Completed</Badge> : <Button size="sm" variant="outline" onClick={() => setProgress(r.id, r.progress === 'in_progress' ? 'completed' : 'in_progress')}>{r.progress === 'in_progress' ? 'Mark done' : 'Start'}</Button>}</li>)}</ul>
      </Card>
      <Card className="p-5"><SectionTitle title="Recommended certifications" /><ul className="grid gap-3 md:grid-cols-3">{data.certifications.map((c: any) => <li key={c.name} className="rounded-xl border border-[#ECE8FB] p-3 text-sm"><b>{c.name}</b><div className="text-xs text-ink-500">{c.provider} · {c.level}</div></li>)}</ul></Card>
      <Modal open={!!guide} onClose={() => setGuide(null)} size="lg" title={`Learn ${guide?.skill || ''}`} subtitle={guide ? `For ${guide.role}` : ''} footer={<><Button variant="outline" onClick={() => setGuide(null)}>Close</Button><Button loading={adding} onClick={learned}><CheckCircle2 className="h-4 w-4" />I know this – add to my skills</Button></>}>
        {guide && <div className="space-y-4 text-sm"><AiBadge meta={guide.meta} /><p>{guide.why}</p>
          <ol className="space-y-2">{guide.steps.map((s: any, i: number) => <li key={i} className="rounded-lg border border-[#ECE8FB] p-3"><div className="flex justify-between gap-2 font-semibold"><span>{i + 1}. {s.title}</span><span className="shrink-0 text-xs font-normal text-ink-500">about {s.hours} h</span></div><p className="mt-1 text-ink-600">{s.detail}</p></li>)}</ol>
          <div><h4 className="font-bold">Project idea</h4><p className="text-ink-600">{guide.project}</p></div>
          {guide.resources.length > 0 && <div><h4 className="font-bold">From the library</h4><ul className="list-disc pl-5">{guide.resources.map((r: any) => <li key={r.id}><a className="link" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> <span className="text-xs text-ink-500">{r.type} · {r.level}</span></li>)}</ul></div>}
          <div><h4 className="font-bold">Questions to practise</h4><ul className="list-disc pl-5">{guide.questions.map((q: string) => <li key={q}>{q}</li>)}</ul></div></div>}
      </Modal>
    </div>
  );
}
