import { Code2, History, Mic, Trash2, Video } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Robot } from '@/components/Illustrations';
import { Badge, Button, Card, EmptyState, ErrorState, Field, PageHeader, PageLoader, Select, Tabs } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { fmtDate, mmss } from '@/utils/format';

export default function MockInterview() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') || 'interview') as 'interview' | 'code' | 'history';
  return (
    <div>
      <PageHeader title="AI Mock Interview" sub="Practise with an AI interviewer, solve coding challenges and track your improvement." />
      <Tabs tabs={[{ id: 'interview', label: 'Interview', icon: <Mic className="h-4 w-4" /> }, { id: 'code', label: 'Code Test', icon: <Code2 className="h-4 w-4" /> }, { id: 'history', label: 'History & Scores', icon: <History className="h-4 w-4" /> }]} value={tab} onChange={(t) => setSp({ tab: t })} className="mb-5" />
      {tab === 'interview' && <Setup />}{tab === 'code' && <CodeIntro />}{tab === 'history' && <History_ />}
    </div>
  );
}

function Setup() {
  const nav = useNavigate();
  const opts = useApi<any>(() => api.get('/interviews/options'));
  const reports = useApi<any>(() => api.get('/reports', { pageSize: 3, kind: '' }));
  const [f, setF] = useState<any>(null);
  if (opts.error) return <ErrorState message={opts.error} onRetry={opts.reload} />;
  if (!opts.data) return <PageLoader />;
  const v = f || { type: 'technical', role: opts.data.detected.role, experience: opts.data.detected.experience, mode: 'voice', questionCount: '8' };
  const set = (k: string, val: string) => setF({ ...v, [k]: val });
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <Card className="p-6">
        <div className="mb-5 flex items-center gap-4"><Robot size={90} /><div><h2 className="text-xl font-extrabold">Start a new mock interview</h2><p className="text-sm text-ink-500">Role and experience were detected {opts.data.detected.fromResume ? 'from your resume and profile' : 'from your profile'} – change them if needed.</p></div></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Interview type"><Select value={v.type} onChange={(e) => set('type', e.target.value)} options={opts.data.types.map((t: any) => ({ value: t.id, label: t.label }))} /></Field>
          <Field label="Role"><Select value={v.role} onChange={(e) => set('role', e.target.value)} options={opts.data.roles} /></Field>
          <Field label="Experience level"><Select value={v.experience} onChange={(e) => set('experience', e.target.value)} options={opts.data.experience} /></Field>
          <Field label="Interview mode"><Select value={v.mode} onChange={(e) => set('mode', e.target.value)} options={[{ value: 'voice', label: 'Audio (voice)' }, { value: 'video', label: 'Video' }, { value: 'text', label: 'Text only' }]} /></Field>
          <Field label="Number of questions"><Select value={v.questionCount} onChange={(e) => set('questionCount', e.target.value)} options={['5', '8', '12']} /></Field>
        </div>
        <div className="mt-6 flex items-center gap-3"><Button size="lg" onClick={() => nav('/mock-interview/start', { state: v })}>{v.mode === 'video' ? <Video className="h-4 w-4" /> : <Mic className="h-4 w-4" />}Continue</Button><span className="text-xs text-ink-500">{v.questionCount} questions · about {Number(v.questionCount) * 2} minutes · up to 3 min per answer</span></div>
      </Card>
      <Card className="p-5"><h3 className="mb-3 font-bold">Previous interviews</h3>
        {!reports.data?.items.length ? <p className="text-sm text-ink-500">No interviews yet. Your reports will appear here.</p> : <ul className="space-y-2">{reports.data.items.map((r: any) => <li key={r.id}><Link to={r.link} className="flex items-center justify-between rounded-xl border border-[#ECE8FB] p-3 hover:bg-brand-50"><div><div className="text-sm font-semibold">{r.role}</div><div className="text-xs text-ink-500">{r.kind} · {fmtDate(r.createdAt)}</div></div><Badge tone={r.score >= 85 ? 'green' : 'blue'}>{r.score}%</Badge></Link></li>)}</ul>}
        <Link to="/mock-interview?tab=history" className="link mt-3 inline-block text-sm">View all history →</Link>
        <div className="mt-4 rounded-xl bg-brand-50 p-3 text-xs text-ink-600"><b>Interview prep:</b> Build a personalised plan from your weak areas in <Link to="/interview-prep" className="link">AI Interview Preparation</Link>.</div></Card>
    </div>
  );
}

function CodeIntro() {
  const nav = useNavigate();
  const opts = useApi<any>(() => api.get('/interviews/options'));
  const [busy, setBusy] = useState(false); const [role, setRole] = useState(''); const [exp, setExp] = useState(''); const [count, setCount] = useState('2');
  if (!opts.data) return <PageLoader />;
  const start = async () => { setBusy(true); try { const s = await api.post('/coding/sessions', { role: role || opts.data.detected.role, experience: exp || opts.data.detected.experience, count: Number(count) }); nav(`/code-test/session/${s.id}`); } catch (e) { toast.error(errMsg(e)); setBusy(false); } };
  return <Card className="p-6"><div className="flex flex-wrap items-start gap-8"><div className="min-w-[280px] flex-1"><h2 className="text-xl font-extrabold">Online Code Test</h2><p className="mt-1 text-sm text-ink-500">Solve role-relevant coding problems in a Monaco editor with a timer. Your solutions are evaluated against hidden and visible test cases and summarised in a detailed report.</p>
    <ul className="mt-4 space-y-2 text-sm text-ink-700"><li>• 2 problems tailored to your role, 15 minutes each</li><li>• JavaScript runs in an isolated browser sandbox (Web Worker); Python, Java and C++ results are <b>simulated</b> and labelled as such</li><li>• You can run custom test cases, reset or format your code</li><li>• Your code is never executed on the application server</li></ul></div>
    <div className="w-full max-w-sm space-y-3"><Field label="Role"><Select value={role || opts.data.detected.role} onChange={(e) => setRole(e.target.value)} options={opts.data.roles} /></Field><Field label="Experience"><Select value={exp || opts.data.detected.experience} onChange={(e) => setExp(e.target.value)} options={opts.data.experience} /></Field><Field label="Number of problems"><Select value={count} onChange={(e) => setCount(e.target.value)} options={['1', '2', '3']} /></Field><Button size="lg" className="w-full" loading={busy} onClick={start}><Code2 className="h-4 w-4" />Start Code Test</Button></div></div></Card>;
}

function History_() {
  const nav = useNavigate();
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/reports', { pageSize: 50 }));
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !data) return <PageLoader />;
  if (!data.items.length) return <Card><EmptyState title="No interview history" text="Complete a mock interview or code test to see scores here." /></Card>;
  const remove = async (r: any) => { try { await api.del(`/${r.category === 'code' ? 'coding' : 'interviews'}/reports/${r.id}`); toast.success('Report deleted'); await refetch(); } catch (e) { toast.error(errMsg(e)); } };
  return <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="bg-brand-50/60"><th className="th">Type</th><th className="th">Role</th><th className="th">Date</th><th className="th">Duration</th><th className="th">Score</th><th className="th text-right">Actions</th></tr></thead><tbody>
    {data.items.map((r: any) => <tr key={r.id} className="border-t border-[#F0ECFB]"><td className="td"><Badge tone={r.category === 'code' ? 'blue' : 'purple'}>{r.kind}</Badge></td><td className="td">{r.role}</td><td className="td">{fmtDate(r.createdAt)}</td><td className="td">{mmss(r.durationSec)}</td><td className="td font-bold">{r.score}%</td><td className="td text-right"><Button size="sm" variant="outline" onClick={() => nav(r.link)}>View report</Button><button aria-label="Delete report" className="ml-1 rounded-lg p-2 text-ink-400 hover:text-red-600" onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></button></td></tr>)}</tbody></table></Card>;
}
