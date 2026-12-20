import { config } from '../config.js';
import { logger } from '../logger.js';
import * as mock from './mock.js';
import { complete, liveConfigured, parseJson } from './live.js';

export interface AiMeta { mode: 'mock' | 'live'; provider: string; simulated: boolean; model?: string; fallbackReason?: string; label: string }
export interface AiResult<T> { data: T; meta: AiMeta }

const mockMeta = (reason?: string): AiMeta => ({ mode: 'mock', provider: 'mock', simulated: true, label: 'Simulated AI (mock mode)', fallbackReason: reason });
function liveMeta(): AiMeta { const c = liveConfigured(); return { mode: 'live', provider: c.provider, model: c.model, simulated: false, label: `Live AI · ${c.provider}${c.model ? ' · ' + c.model : ''}` }; }

/**
 * Runs `liveFn` when a live provider is configured, falling back to the deterministic mock result on any failure.
 * The returned `meta` always states whether the result was simulated or live-generated.
 */
async function run<T>(feature: string, mockFn: () => T | Promise<T>, liveFn?: () => Promise<T>): Promise<AiResult<T>> {
  const live = liveConfigured();
  if (live.ok && liveFn) {
    try { return { data: await liveFn(), meta: liveMeta() }; }
    catch (e) { logger.warn('Live AI failed, falling back to mock', { feature, error: String(e) }); return { data: await mockFn(), meta: mockMeta(`Live AI failed (${String(e).slice(0, 80)})`) }; }
  }
  return { data: await mockFn(), meta: mockMeta(config.ai.mode === 'live' ? live.reason : undefined) };
}

const SYS = 'You are the AI Career Accelerator assistant for Indian engineering students and fresh graduates. Be concise, specific, encouraging and actionable.';

export const aiService = {
  status() {
    const l = liveConfigured();
    return { configuredMode: config.ai.mode, effectiveMode: l.ok ? 'live' : 'mock', provider: l.ok ? l.provider : 'mock', model: l.model, reason: l.ok ? undefined : l.reason, providers: ['openai', 'azure', 'anthropic'], features: ['career-coach', 'resume-summary', 'bullet-rewrite', 'cover-letter', 'interview-evaluation', 'coding-feedback', 'ats-scoring*', 'jd-matching*', 'job-recommendation*', 'skill-gap*', 'learning-recommendations*'], note: '* deterministic scoring engines (always simulated/rule-based, even in live mode)' };
  },
  coachReply(ctx: mock.CoachCtx, message: string, history: { role: 'user' | 'assistant'; content: string }[]) {
    return run('coach', () => mock.coachReply(ctx, message), async () => {
      const context = `Student: ${ctx.profile.fullName}, ${ctx.profile.degree} ${ctx.profile.branch}, target role ${ctx.roleName}. Skills: ${ctx.profile.skills.map((s: any) => `${s.name}(${s.level}/5)`).join(', ')}. ATS score: ${ctx.ats?.score}. Skill gaps: ${(ctx.gap?.missing || []).map((m: any) => m.name).join(', ')}. Top jobs: ${(ctx.topJobs || []).slice(0, 3).map((j: any) => `${j.title} at ${j.company} (${j.matchScore}%)`).join('; ')}.`;
      return complete({ system: `${SYS} Use markdown. Context: ${context}`, user: message, history: history.slice(-10), maxTokens: 700 });
    });
  },
  analyzeResume(sections: any, role: string, jd?: string) { return run('ats', () => mock.scoreResume(sections, role, jd)); },
  compareJd(sections: any, jd: string, role?: string) { return run('jd-match', () => mock.compareWithJd(sections, jd, role)); },
  skillGap(skills: string[], role: string) { return run('skill-gap', () => mock.skillGap(skills, role)); },
  generateSummary(profile: any, role: string, sections?: any) {
    return run('summary', () => mock.generateSummary(profile, role, sections), async () => (await complete({ system: SYS, user: `Write a 50-70 word ATS-friendly professional summary for a resume. Role: ${role}. Profile: ${JSON.stringify({ degree: profile.degree, branch: profile.branch, skills: profile.skills?.slice(0, 8), projects: profile.projects?.slice(0, 2), internships: profile.internships })}. No first person pronouns.`, maxTokens: 300 })).trim());
  },
  rewriteBullets(bullets: string[], role: string) {
    return run('bullets', () => mock.rewriteBullets(bullets, role), async () => {
      const r = parseJson<{ items: { original: string; improved: string }[] }>(await complete({ system: SYS, user: `Rewrite these resume bullets for a ${role} role: strong action verb, quantified impact, concise. Return {"items":[{"original":"...","improved":"..."}]}. Bullets: ${JSON.stringify(bullets)}`, json: true, maxTokens: 900 }));
      return r.items;
    });
  },
  coverLetter(profile: any, job: any, company: any) {
    return run('cover-letter', () => mock.coverLetter(profile, job, company), async () => (await complete({ system: SYS, user: `Write a 180-220 word tailored cover letter. Candidate: ${JSON.stringify({ name: profile.fullName, degree: profile.degree, branch: profile.branch, skills: profile.skills?.slice(0, 8), projects: profile.projects?.slice(0, 2) })}. Job: ${job?.title} at ${company?.name}. Requirements: ${(job?.requirements || []).join('; ')}.`, maxTokens: 600 })).trim());
  },
  evaluateAnswer(q: any, transcript: string, durationSec: number) {
    return run('evaluate-answer', () => mock.evaluateAnswer(q, transcript, durationSec), async () => {
      const base = mock.evaluateAnswer(q, transcript, durationSec);
      if (!transcript.trim()) return base;
      const r = parseJson<{ score: number; feedback: string[]; improvements: string[] }>(await complete({ system: SYS, user: `Evaluate this interview answer for a fresher. Question: "${q.question}". Reference points: ${q.keywords.join(', ')}. Answer: "${transcript}". Return {"score":0-10,"feedback":[2-3 strings],"improvements":[2-3 strings]}.`, json: true, maxTokens: 400 }));
      const score = Math.max(0, Math.min(10, Number(r.score) || base.score));
      return { ...base, score, status: score >= 7 ? 'Correct' as const : score >= 4 ? 'Partial' as const : 'Wrong' as const, feedback: r.feedback?.length ? r.feedback : base.feedback, improvements: r.improvements?.length ? r.improvements : base.improvements };
    });
  },
  codingFeedback(problem: any, results: { passed: boolean }[], code: string) {
    return run('coding-feedback', () => mock.codingFeedback(problem, results, code), async () => {
      const base = mock.codingFeedback(problem, results, code);
      const txt = await complete({ system: SYS, user: `Review this solution for "${problem.title}". Passed ${results.filter((r) => r.passed).length}/${results.length} tests. Code:\n${code}\nGive 3 short bullet-point observations (correctness, complexity, style).`, maxTokens: 300 });
      return { ...base, feedback: txt.split('\n').map((l) => l.replace(/^[-*\d.\s]+/, '').trim()).filter(Boolean).slice(0, 4) };
    });
  },
};
export type { CoachCtx } from './mock.js';
