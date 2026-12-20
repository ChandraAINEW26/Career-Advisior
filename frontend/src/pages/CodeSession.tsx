import Editor from '@monaco-editor/react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Lightbulb, Play, RotateCcw, Send, Wand2, XCircle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import '@/features/code/monaco';
import { runJs } from '@/features/code/runJs';
import { Badge, Button, Card, ErrorState, PageLoader, Select, Spinner, Tabs, Textarea } from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlays';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { cn } from '@/utils/cn';
import { hms } from '@/utils/format';

type Lang = 'javascript' | 'python' | 'java' | 'cpp';
export default function CodeSession() {
  const { id } = useParams(); const nav = useNavigate();
  const { data: s, error, reload } = useApi<any>(() => api.get(`/coding/sessions/${id}`), [id]);
  const [pi, setPi] = useState(0); const [lang, setLang] = useState<Lang>('javascript');
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<'cases' | 'custom' | 'results'>('cases');
  const [results, setResults] = useState<any>(null); const [running, setRunning] = useState(false); const [submitting, setSubmitting] = useState(false);
  const [left, setLeft] = useState(0); const [custom, setCustom] = useState('[2,7,11,15], 9\n[0]'); const [confirm, setConfirm] = useState(false); const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const editor = useRef<any>(null); const finishing = useRef(false);
  const p = s?.problems?.[pi];
  useEffect(() => { if (s) { if (s.status === 'completed') nav(`/code-test/completed/${s.id}`, { replace: true }); const sub: Record<string, boolean> = {}; s.submissions.forEach((x: any) => { sub[x.problemId] = true; }); setSubmitted(sub); setLeft(Math.max(0, Math.round((new Date(s.endsAt).getTime() - Date.now()) / 1000))); } }, [s, nav]);
  useEffect(() => { if (!s) return; const t = setInterval(() => setLeft((l) => l - 1), 1000); return () => clearInterval(t); }, [s]);
  const key = p ? `${p.id}:${lang}` : '';
  const code = codes[key] ?? (p ? (s.submissions.find((x: any) => x.problemId === p.id && x.language === lang)?.code ?? p.starterCode[lang]) : '');
  const cases = p?.testCases || [];
  const visible = useMemo(() => cases.filter((c: any) => !c.hidden), [cases]);
  useEffect(() => { setResults(null); setTab('cases'); }, [pi, lang]);

  const execute = async (list: any[]) => {
    if (lang === 'javascript') { const r = await runJs(code, p.functionName, list.map((c: any) => ({ id: c.id, input: c.input, expected: c.expected }))); return { simulated: false, results: list.map((c: any) => { const o = r.results.find((x) => x.testId === c.id)!; return { ...c, ...o, actual: o.actual }; }), logs: r.logs, note: 'Executed in an isolated browser Web Worker.' }; }
    const r = await api.post('/coding/run', { problemId: p.id, language: lang, code }); return { ...r, results: r.results.filter((x: any) => list.some((c: any) => c.id === x.testId)).map((x: any) => ({ ...x, id: x.testId })) };
  };
  const run = async () => {
    setRunning(true); setTab('results');
    try {
      if (tab === 'custom' || results?.custom) { /* handled below */ }
      setResults(await execute(visible));
    } catch (e) { toast.error(errMsg(e)); } finally { setRunning(false); }
  };
  const runCustom = async () => {
    let parsed: { input: unknown[]; expected: unknown }[];
    try { const lines = custom.trim().split('\n'); if (lines.length < 2) throw new Error('Provide the input on line 1 and the expected output on line 2'); parsed = [{ input: JSON.parse(`[${lines[0]}]`), expected: JSON.parse(lines[1]) }]; } catch (e: any) { return toast.error(`Custom test format: line 1 = comma separated arguments (JSON), line 2 = expected (JSON). ${e.message}`); }
    setRunning(true); setTab('results');
    try {
      if (lang === 'javascript') { const r = await runJs(code, p.functionName, parsed.map((c, i) => ({ id: `custom${i}`, ...c }))); setResults({ simulated: false, note: 'Custom test executed in an isolated browser Web Worker.', logs: r.logs, results: r.results.map((o, i) => ({ id: o.testId, label: 'Custom', inputDisplay: custom.split('\n')[0], expected: parsed[i].expected, ...o })) }); }
      else { const r = await api.post('/coding/run', { problemId: p.id, language: lang, code, custom: parsed }); setResults({ ...r, results: r.results.map((x: any) => ({ ...x, id: x.testId, label: 'Custom' })) }); }
    } catch (e) { toast.error(errMsg(e)); } finally { setRunning(false); }
  };
  const submit = async () => {
    setSubmitting(true);
    try {
      let body: any = { problemId: p.id, language: lang, code, executionMode: 'simulated' };
      if (lang === 'javascript') { const t0 = performance.now(); const r = await runJs(code, p.functionName, cases.map((c: any) => ({ id: c.id, input: c.input, expected: c.expected }))); body = { ...body, executionMode: 'browser-sandbox', runtimeMs: Math.round(performance.now() - t0), results: r.results.map((o) => ({ testId: o.testId, passed: o.passed, actual: o.actual, error: o.error })) }; }
      const sub = await api.post(`/coding/sessions/${id}/submissions`, body);
      setSubmitted((x) => ({ ...x, [p.id]: true })); toast.success(`Submitted: ${sub.passedCount}/${sub.total} test cases passed${sub.executionMode === 'simulated' ? ' (simulated)' : ''}`);
      if (pi < s.problems.length - 1) setPi(pi + 1);
    } catch (e) { toast.error(errMsg(e)); } finally { setSubmitting(false); }
  };
  const finish = async () => { if (finishing.current) return; finishing.current = true; try { await api.post(`/coding/sessions/${id}/complete`); nav(`/code-test/completed/${id}`); } catch (e) { toast.error(errMsg(e)); finishing.current = false; setConfirm(false); } };
  useEffect(() => { if (s && left <= 0 && s.status !== 'completed') { toast.info('Time is up – submitting your test'); void finish(); }   }, [left <= 0]);
  const format = () => editor.current?.getAction('editor.action.formatDocument')?.run();
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!s || !p) return <PageLoader />;
  const langs = s.languages;
  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"><div className="flex items-center gap-2"><Badge tone="purple">Code Test</Badge><span className="text-sm font-semibold">{s.role}</span></div>
        <div className="flex items-center gap-1">{s.problems.map((x: any, i: number) => <button key={x.id} onClick={() => setPi(i)} aria-current={i === pi} className={cn('flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold', i === pi ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700')}>{submitted[x.id] && <CheckCircle2 className="h-3.5 w-3.5" />}Problem {i + 1}</button>)}</div>
        <div className="flex items-center gap-3"><span role="timer" aria-label="Time remaining" className={cn('rounded-full px-3 py-1 text-sm font-bold tabular-nums', left < 300 ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-700')}>{hms(left)}</span><Button variant="danger" size="sm" onClick={() => setConfirm(true)}>Finish test</Button></div></Card>
      <div className="grid gap-3 xl:grid-cols-[minmax(320px,0.9fr)_1.4fr]">
        <Card className="max-h-[calc(100vh-11rem)] overflow-y-auto p-5">
          <div className="mb-2 flex items-center gap-2"><h2 className="text-lg font-extrabold">{p.title}</h2><Badge tone={p.difficulty === 'Easy' ? 'green' : p.difficulty === 'Medium' ? 'yellow' : 'red'}>{p.difficulty}</Badge></div>
          <div className="mb-3 flex flex-wrap gap-1">{p.topics.map((t: string) => <span key={t} className="chip">{t}</span>)}</div>
          <p className="whitespace-pre-wrap text-sm text-ink-700">{p.description.replace(/`/g, '')}</p>
          <h4 className="mb-1 mt-4 text-sm font-bold">Examples</h4>{p.examples.map((e: any, i: number) => <div key={i} className="mb-2 rounded-lg bg-brand-50/60 p-3 text-xs"><div><b>Input:</b> <code>{e.input}</code></div><div><b>Output:</b> <code>{e.output}</code></div>{e.explanation && <div className="text-ink-500">{e.explanation}</div>}</div>)}
          <h4 className="mb-1 mt-3 text-sm font-bold">Constraints</h4><ul className="list-disc pl-5 text-xs text-ink-600">{p.constraints.map((c: string) => <li key={c}>{c}</li>)}</ul>
          <details className="mt-3 text-sm"><summary className="flex cursor-pointer items-center gap-1 font-semibold text-brand-700"><Lightbulb className="h-4 w-4" />Hints</summary><ul className="mt-1 list-disc pl-5 text-xs text-ink-600">{p.hints.map((h: string) => <li key={h}>{h}</li>)}</ul></details>
          <div className="mt-4 flex justify-between"><Button size="sm" variant="ghost" disabled={pi === 0} onClick={() => setPi(pi - 1)}><ChevronLeft className="h-4 w-4" />Prev</Button><Button size="sm" variant="ghost" disabled={pi === s.problems.length - 1} onClick={() => setPi(pi + 1)}>Next<ChevronRight className="h-4 w-4" /></Button></div>
        </Card>
        <div className="space-y-3">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE8FB] px-3 py-2"><div className="flex items-center gap-2"><Select aria-label="Language" className="h-9 w-52" value={lang} onChange={(e) => setLang(e.target.value as Lang)} options={langs.map((l: any) => ({ value: l.id, label: l.label }))} />{lang !== 'javascript' && <Badge tone="yellow"><AlertTriangle className="mr-1 inline h-3 w-3" />Simulated execution</Badge>}</div>
              <div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => setCodes({ ...codes, [key]: p.starterCode[lang] })}><RotateCcw className="h-3.5 w-3.5" />Reset</Button><Button size="sm" variant="ghost" onClick={format}><Wand2 className="h-3.5 w-3.5" />Format</Button><Button size="sm" variant="outline" loading={running} onClick={run}><Play className="h-3.5 w-3.5" />Run</Button><Button size="sm" loading={submitting} onClick={submit}><Send className="h-3.5 w-3.5" />Submit</Button></div></div>
            <Editor height="46vh" language={langs.find((l: any) => l.id === lang)?.monaco || lang} value={code} onChange={(v) => setCodes({ ...codes, [key]: v ?? '' })} onMount={(e) => { editor.current = e; }} loading={<Spinner />} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, scrollBeyondLastLine: false, tabSize: 2, ariaLabel: 'Code editor' }} theme="vs" />
          </Card>
          <Card className="p-4">
            <Tabs tabs={[{ id: 'cases', label: `Test Cases (${visible.length})` }, { id: 'custom', label: 'Custom Test' }, { id: 'results', label: 'Results' }]} value={tab} onChange={setTab} className="mb-3" />
            {tab === 'cases' && <ul className="space-y-2">{visible.map((c: any) => <li key={c.id} className="rounded-lg border border-[#ECE8FB] p-2 text-xs"><b>{c.label}</b> · input <code>{c.inputDisplay}</code> → expected <code>{JSON.stringify(c.expected)}</code></li>)}<li className="text-xs text-ink-400">+ {cases.length - visible.length} hidden test case(s) are evaluated on submit.</li></ul>}
            {tab === 'custom' && <div><p className="mb-1 text-xs text-ink-500">Line 1: arguments as JSON separated by commas. Line 2: expected output as JSON.</p><Textarea aria-label="Custom test" rows={3} className="font-mono text-xs" value={custom} onChange={(e) => setCustom(e.target.value)} /><Button size="sm" className="mt-2" loading={running} onClick={runCustom}>Run custom test</Button></div>}
            {tab === 'results' && (running ? <div className="flex items-center gap-2 text-sm"><Spinner />Running…</div> : !results ? <p className="text-sm text-ink-500">Run your code to see results.</p> : <div>
              <p className={cn('mb-2 text-xs', results.simulated ? 'text-amber-700' : 'text-emerald-700')}>{results.note}</p>
              <div className="mb-2 text-sm font-semibold">{results.results.filter((r: any) => r.passed).length}/{results.results.length} passed</div>
              <ul className="space-y-1.5">{results.results.map((r: any, i: number) => <li key={r.id || i} className={cn('rounded-lg border p-2 text-xs', r.passed ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50')}><div className="flex items-center gap-1 font-semibold">{r.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-red-600" />}{r.label || `Case ${i + 1}`}{r.ms != null && <span className="ml-auto font-normal text-ink-500">{r.ms} ms</span>}</div>{!r.passed && <div className="mt-1 font-mono">{r.error ? `Error: ${r.error}` : <>expected {JSON.stringify(r.expected)} · got {JSON.stringify(r.actual)}</>}</div>}</li>)}</ul>
              {results.logs?.length > 0 && <pre className="mt-2 max-h-24 overflow-auto rounded bg-ink-900 p-2 text-[11px] text-emerald-300">{results.logs.join('\n')}</pre>}</div>)}
          </Card>
        </div>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={finish} title="Finish the code test?" confirmLabel="Finish & get report" message={`You have submitted ${Object.keys(submitted).length} of ${s.problems.length} problem(s). Unsubmitted problems are scored as not attempted.`} />
    </div>
  );
}
