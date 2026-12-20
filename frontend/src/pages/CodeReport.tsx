import { Printer, RotateCcw } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Card, ErrorState, PageHeader, PageLoader, Progress, ScoreRing, SectionTitle, scoreColor, statusTone } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { fmtDateTime, mmss } from '@/utils/format';

export default function CodeReport() {
  const { id } = useParams(); const nav = useNavigate();
  const { data: r, error, reload } = useApi<any>(() => api.get(`/coding/reports/${id}`), [id]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!r) return <PageLoader />;
  const retake = async () => { try { const s = await api.post(`/coding/reports/${r.id}/retake`); nav(`/code-test/session/${s.id}`); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div>
      <PageHeader breadcrumb={<Link to="/applications?tab=reports" className="link text-sm">← My Reports</Link>} title="Code Test Report" sub={`${r.role} · ${r.experience} · ${fmtDateTime(r.createdAt)}`} actions={<div className="flex gap-2"><Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / PDF</Button><Button onClick={retake}><RotateCcw className="h-4 w-4" />Retake</Button></div>} />
      <p className="mb-4 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 ring-1 ring-amber-200">Execution mode: <b>{r.executionMode === 'browser-sandbox' ? 'JavaScript executed in an isolated browser sandbox' : 'Simulated – non-JavaScript results are estimated, and your code never ran on the server'}</b>. Code quality and complexity feedback come from the simulated rule-based evaluator.</p>
      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="flex flex-col items-center p-6"><ScoreRing value={r.score} size={150} stroke={14} label={`${r.score}%`} sub="Overall" /><Badge tone={r.score >= 85 ? 'green' : r.score >= 70 ? 'blue' : 'orange'} className="mt-3">{r.grade}</Badge><div className="mt-3 text-xs text-ink-500">Time {mmss(r.durationSec)}</div></Card>
        <Card className="p-5"><SectionTitle title="Evaluation" />{Object.entries(r.evaluation).map(([k, v]: any) => <div key={k} className="mb-3"><div className="flex justify-between text-sm"><span>{k}</span><b>{v}%</b></div><Progress value={v} color={scoreColor(v)} /></div>)}<div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-lg bg-emerald-50 p-2">Correct<div className="text-lg font-bold text-emerald-700">{r.correct}</div></div><div className="rounded-lg bg-amber-50 p-2">Partial<div className="text-lg font-bold text-amber-700">{r.partial}</div></div><div className="rounded-lg bg-red-50 p-2">Incorrect<div className="text-lg font-bold text-red-700">{r.incorrect}</div></div></div><div className="mt-3 text-sm">Test cases passed: <b>{r.testCasesPassed}/{r.testCasesTotal}</b></div></Card>
        <Card className="p-5"><SectionTitle title="Feedback" /><p className="text-sm text-ink-700">{r.feedback}</p><h4 className="mb-1 mt-4 font-bold">Next steps</h4><ul className="list-disc space-y-1 pl-5 text-sm">{r.nextSteps.map((s: string) => <li key={s}>{s}</li>)}</ul><Link to="/interview-prep" className="link mt-3 inline-block text-sm">Open my preparation plan →</Link></Card>
      </div>
      <Card className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="bg-brand-50/60"><th className="th">Problem</th><th className="th">Difficulty</th><th className="th">Language</th><th className="th">Result</th><th className="th">Test cases</th><th className="th">Time</th><th className="th">Space</th></tr></thead><tbody>{r.problems.map((p: any) => <tr key={p.problemId} className="border-t border-[#F0ECFB]"><td className="td font-semibold">{p.title}</td><td className="td"><Badge tone={p.difficulty === 'Easy' ? 'green' : p.difficulty === 'Medium' ? 'yellow' : 'red'}>{p.difficulty}</Badge></td><td className="td capitalize">{p.language}</td><td className="td"><Badge tone={statusTone(p.status)}>{p.status}</Badge></td><td className="td">{p.passed}/{p.total}</td><td className="td">{p.timeComplexity}</td><td className="td">{p.spaceComplexity}</td></tr>)}</tbody></table></Card>
    </div>
  );
}
