import { aiService } from '../ai/index.js';
import { gradeFor, simulateExecution } from '../ai/mock.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Obj as Rec } from '../types.js';
import { newId, nowIso, paginate } from '../utils.js';
import { logActivity, notify } from './notification.service.js';

export const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node 20)', monaco: 'javascript', ext: 'js', execution: 'browser-sandbox' },
  { id: 'python', label: 'Python (3.11)', monaco: 'python', ext: 'py', execution: 'simulated' },
  { id: 'java', label: 'Java (17)', monaco: 'java', ext: 'java', execution: 'simulated' },
  { id: 'cpp', label: 'C++ (17)', monaco: 'cpp', ext: 'cpp', execution: 'simulated' },
];
const EXEC_NOTE = 'JavaScript runs inside an isolated Web Worker in your browser. Other languages use clearly labelled simulated evaluation. User code is never executed on the application server; connect an isolated runner (e.g. Judge0 / Firecracker) to enable real multi-language execution.';

export async function listProblems(q: { q?: string; difficulty?: string; topic?: string; role?: string; page?: number; pageSize?: number }) {
  let items = await repo('codingProblems').all();
  if (q.q) items = items.filter((p) => `${p.title} ${p.topics.join(' ')}`.toLowerCase().includes(q.q!.toLowerCase()));
  if (q.difficulty) items = items.filter((p) => p.difficulty === q.difficulty);
  if (q.topic) items = items.filter((p) => p.topics.includes(q.topic));
  if (q.role) items = items.filter((p) => p.roles.includes(q.role));
  return paginate(items.map((x) => { const p = { ...x }; delete p.solution; delete p.starterCode; return p; }), q.page || 1, q.pageSize || 12);
}
async function problemWithCases(id: string, includeSolution = false) {
  const p = await repo('codingProblems').get(id);
  if (!p) throw notFound('Problem');
  const cases = (await repo('codingTestCases').find((t) => t.problemId === id));
  const { solution, ...rest } = p;
  return { ...rest, ...(includeSolution ? { solution } : {}), testCases: cases };
}
export async function getProblem(id: string) { return problemWithCases(id); }

export async function startTest(userId: string, c: { role: string; experience: string; count?: number }) {
  const problems = await repo('codingProblems').all();
  const roleSet = problems.filter((p) => p.roles.includes(c.role));
  const pool = roleSet.length >= 3 ? roleSet : problems;
  const fresher = /fresher|intern|0/i.test(c.experience);
  const easy = pool.filter((p) => p.difficulty === 'Easy'); const med = pool.filter((p) => p.difficulty === 'Medium');
  const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
  const n = Math.min(c.count || 3, 5);
  const picks = [...shuffle(easy).slice(0, fresher ? Math.ceil(n / 2) : 1), ...shuffle(med).slice(0, fresher ? Math.floor(n / 2) : n - 1)].slice(0, n);
  const session = await repo('codingSessions').insert({ id: newId('ct'), userId, role: c.role, experience: c.experience, problemIds: picks.map((p) => p.id), status: 'in_progress', durationLimitMin: 60, startedAt: nowIso(), completedAt: null, reportId: null, source: 'simulated' });
  return getSession(userId, session.id);
}
export async function getSession(userId: string, id: string) {
  const s = await repo('codingSessions').get(id);
  if (!s) throw notFound('Code test');
  if (s.userId !== userId) throw forbidden();
  const problems = await Promise.all(s.problemIds.map((pid: string) => problemWithCases(pid)));
  const submissions = await repo('codingSubmissions').find((x) => x.sessionId === id);
  return { ...s, problems, submissions, languages: LANGUAGES, executionNote: EXEC_NOTE, endsAt: new Date(new Date(s.startedAt).getTime() + s.durationLimitMin * 60000).toISOString() };
}
/** Server-side evaluation is always simulated: arbitrary code is never executed on the API server. */
export async function simulateRun(problemId: string, language: string, code: string, custom?: { input: any[]; expected: any }[]) {
  const p = await repo('codingProblems').get(problemId);
  if (!p) throw notFound('Problem');
  const stored = await repo('codingTestCases').find((t) => t.problemId === problemId && !t.hidden);
  const cases = [...stored, ...(custom || []).map((c, i) => ({ id: `custom_${i}`, inputDisplay: c.input.map((x) => JSON.stringify(x)).join(', '), expected: c.expected, hidden: false }))];
  return { simulated: true, language, results: simulateExecution(p, language, code, cases), note: 'Simulated execution — results are heuristic. ' + EXEC_NOTE };
}

export async function submit(userId: string, sessionId: string, s: { problemId: string; language: string; code: string; results?: { testId: string; passed: boolean; actual?: any; error?: string }[]; executionMode: 'browser-sandbox' | 'simulated'; runtimeMs?: number }) {
  const session = await repo('codingSessions').get(sessionId);
  if (!session || session.userId !== userId) throw notFound('Code test');
  if (session.status === 'completed') throw badRequest('Test already completed');
  if (!session.problemIds.includes(s.problemId)) throw badRequest('Problem is not part of this test');
  const cases = await repo('codingTestCases').find((t) => t.problemId === s.problemId);
  let results: Rec[];
  let mode = s.executionMode;
  if (mode === 'browser-sandbox' && s.language === 'javascript' && s.results?.length) {
    const byId = new Map(s.results.map((r) => [r.testId, r]));
    results = cases.map((c) => { const r = byId.get(c.id); return { testId: c.id, input: c.inputDisplay, expected: c.expected, actual: r?.actual ?? null, passed: !!r?.passed, error: r?.error }; });
  } else {
    const p = (await repo('codingProblems').get(s.problemId))!;
    results = simulateExecution(p, s.language, s.code, cases);
    mode = 'simulated';
  }
  const passedCount = results.filter((r) => r.passed).length;
  const prev = await repo('codingSubmissions').findOne((x) => x.sessionId === sessionId && x.problemId === s.problemId);
  const rec = { id: prev?.id || newId('csub'), userId, sessionId, problemId: s.problemId, language: s.language, code: s.code, results, passedCount, total: results.length, executionMode: mode, runtimeMs: s.runtimeMs || 0, submittedAt: nowIso() };
  await repo('codingSubmissions').replace(rec);
  return rec;
}

export async function complete(userId: string, sessionId: string) {
  const session = await repo('codingSessions').get(sessionId);
  if (!session || session.userId !== userId) throw notFound('Code test');
  if (session.status === 'completed' && session.reportId) return { session, report: await repo('codingReports').get(session.reportId) };
  const probs: Rec[] = [];
  let mode = 'simulated';
  for (const pid of session.problemIds) {
    const p = (await repo('codingProblems').get(pid))!;
    const sub = await repo('codingSubmissions').findOne((x) => x.sessionId === sessionId && x.problemId === pid);
    const total = sub?.total ?? (await repo('codingTestCases').count((t) => t.problemId === pid));
    const passed = sub?.passedCount ?? 0;
    const fb = sub ? await aiService.codingFeedback(p, sub.results, sub.code) : null;
    if (sub?.executionMode === 'browser-sandbox') mode = 'browser-sandbox';
    probs.push({ problemId: pid, title: p.title, difficulty: p.difficulty, language: sub?.language || '-', status: !sub || passed === 0 ? 'Incorrect' : passed === total ? 'Correct' : 'Partially Correct', passed, total, timeComplexity: p.solution.timeComplexity, spaceComplexity: p.solution.spaceComplexity, code: sub?.code || '', testResults: (sub?.results || []).slice(0, 6).map((r: any) => ({ input: r.input, expected: r.expected, actual: r.actual, passed: r.passed })), submissionId: sub?.id || null, feedback: fb?.data.feedback || ['Not attempted.'], solution: p.solution, _fb: fb?.data });
  }
  const passed = probs.reduce((s, p) => s + p.passed, 0);
  const total = probs.reduce((s, p) => s + p.total, 0);
  const score = Math.round((passed / Math.max(total, 1)) * 100);
  const evals = probs.map((p) => p._fb).filter(Boolean);
  const mean = (k: string) => (evals.length ? Math.round(evals.reduce((s: number, e: any) => s + e[k], 0) / evals.length) : 0);
  const durationSec = Math.min(Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000), session.durationLimitMin * 60);
  const report = await repo('codingReports').insert({
    id: newId('cr'), userId, sessionId, role: session.role, experience: session.experience, score, grade: gradeFor(score), durationSec, totalProblems: probs.length,
    correct: probs.filter((p) => p.status === 'Correct').length, partial: probs.filter((p) => p.status === 'Partially Correct').length, incorrect: probs.filter((p) => p.status === 'Incorrect').length, testCasesPassed: passed, testCasesTotal: total,
    problems: probs.map(({ _fb, ...p }) => p), evaluation: { 'Problem Solving': mean('problemSolving'), 'Code Quality': mean('codeQuality'), 'Efficiency & Optimization': mean('efficiency') },
    feedback: score >= 85 ? 'Excellent work — solutions are correct and well structured.' : score >= 60 ? 'Good problem-solving. Review edge cases (empty input, duplicates, negatives) and validate inputs to make solutions more robust.' : 'Focus on understanding the core approach first, then handle edge cases. Review the suggested solutions below.',
    nextSteps: ['Review detailed solutions', 'Practise similar problems', 'Retake the test to improve your score'], executionMode: mode, executionNote: EXEC_NOTE, createdAt: nowIso(), source: 'mock',
  });
  const updated = await repo('codingSessions').update(sessionId, { status: 'completed', completedAt: nowIso(), reportId: report.id });
  await logActivity(userId, { type: 'interview', title: 'Completed code test', subtitle: `${session.role} (${score}%)`, link: `/reports/code/${report.id}` });
  await notify(userId, { type: 'assessment', title: 'Code test report ready', message: `Your ${session.role} code test scored ${score}% (${report.grade}).`, link: `/reports/code/${report.id}` });
  return { session: updated, report };
}
export async function listReports(userId: string) { return (await repo('codingReports').find((r) => r.userId === userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(({ problems, ...r }) => ({ ...r, problems: problems.map((p: any) => ({ title: p.title, status: p.status })) })); }
export async function getReport(userId: string, id: string) {
  const r = await repo('codingReports').get(id);
  if (!r) throw notFound('Report');
  if (r.userId !== userId) throw forbidden();
  return r;
}
export async function retake(userId: string, reportId: string) { const r = await getReport(userId, reportId); return startTest(userId, { role: r.role, experience: r.experience, count: r.totalProblems }); }
export async function deleteReport(userId: string, id: string) { const r = await getReport(userId, id); await repo('codingReports').remove(id); await repo('codingSessions').remove(r.sessionId); await repo('codingSubmissions').removeWhere((s) => s.sessionId === r.sessionId); return true; }
export async function history(userId: string) { return listReports(userId); }
