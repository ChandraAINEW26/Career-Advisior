import { aiService } from '../ai/index.js';
import { recommendResources } from '../ai/mock.js';
import { forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Rec } from '../types.js';
import { newId, nowIso } from '../utils.js';
import { getPrefs, getProfile, primaryResume } from './context.js';
import { scoreJob } from './job.service.js';
import { skillGapFor } from './profile.service.js';

export const SUGGESTED_PROMPTS = [
  'Tailor my resume for a Senior Product Manager role', 'Give me interview practice for Software Engineer', 'What skills should I learn next for my career?', 'Suggest jobs that fit my profile', 'Review my cover letter',
];

async function ownSession(userId: string, id: string) {
  const s = await repo('chatSessions').get(id);
  if (!s) throw notFound('Chat');
  if (s.userId !== userId) throw forbidden();
  return s;
}
export async function listSessions(userId: string, q?: string) {
  const sessions = (await repo('chatSessions').find((s) => s.userId === userId)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  if (!q) return sessions;
  const msgs = await repo('chatMessages').all();
  const ql = q.toLowerCase();
  return sessions.filter((s) => s.title.toLowerCase().includes(ql) || msgs.some((m) => m.sessionId === s.id && m.content.toLowerCase().includes(ql)));
}
export async function createSession(userId: string, title?: string) {
  const at = nowIso();
  return repo('chatSessions').insert({ id: newId('cs'), userId, title: title || 'New chat', pinned: false, createdAt: at, updatedAt: at });
}
export async function renameSession(userId: string, id: string, patch: { title?: string; pinned?: boolean }) {
  await ownSession(userId, id);
  return repo('chatSessions').update(id, { ...(patch.title !== undefined ? { title: patch.title } : {}), ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}) });
}
export async function deleteSession(userId: string, id: string) {
  await ownSession(userId, id);
  await repo('chatMessages').removeWhere((m) => m.sessionId === id);
  return repo('chatSessions').remove(id);
}
export async function listMessages(userId: string, id: string) {
  await ownSession(userId, id);
  return (await repo('chatMessages').find((m) => m.sessionId === id)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export async function addAttachment(userId: string, f: { originalName: string; storedName: string; size: number; ext: string }) {
  return repo('coachAttachments').insert({ id: newId('att'), userId, name: f.originalName, storedName: f.storedName, size: f.size, ext: f.ext, createdAt: nowIso() });
}

async function buildContext(userId: string) {
  const [profile, prefs, resume, gap, reports, codeReports, resources, jobs, companies] = await Promise.all([
    getProfile(userId), getPrefs(userId), primaryResume(userId), skillGapFor(userId),
    repo('interviewReports').find((r) => r.userId === userId), repo('codingReports').find((r) => r.userId === userId),
    repo('learningResources').all(), repo('jobs').all(), repo('companies').all(),
  ]);
  const cm = new Map(companies.map((c) => [c.id, c]));
  const topJobs = jobs.map((j) => ({ title: j.title, company: cm.get(j.companyId)?.name, location: j.location.city, matchScore: scoreJob(profile, prefs, j) })).sort((a, b) => b.matchScore - a.matchScore).slice(0, 5);
  const ats = resume ? (await aiService.analyzeResume(resume.sections, resume.targetRole || profile.targetRole)).data : undefined;
  return { profile, prefs, resume, ats, gap, topJobs, resources: recommendResources(gap.missing.map((m: any) => m.name), resources, profile.targetRole, 4), reports: reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), codeReports, roleName: profile.targetRole };
}

export async function sendMessage(userId: string, sessionId: string | undefined, content: string, attachmentIds: string[] = []) {
  const session = sessionId ? await ownSession(userId, sessionId) : await createSession(userId, content.slice(0, 48));
  const attachments = (await Promise.all(attachmentIds.map((id) => repo('coachAttachments').get(id)))).filter((a): a is Rec => !!a && a.userId === userId).map((a) => ({ id: a.id, name: a.name, size: a.size }));
  const history = (await listMessages(userId, session.id)).map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
  const userMsg = await repo('chatMessages').insert({ id: newId('cm'), sessionId: session.id, role: 'user', content, attachments, createdAt: nowIso(), meta: null });
  const ctx = await buildContext(userId);
  const attachNote = attachments.length ? `\n\n_📎 I've noted your attachment${attachments.length > 1 ? 's' : ''} (${attachments.map((a) => a.name).join(', ')}). File contents are not parsed in this build; I'm using your saved resume and profile for personalised guidance._` : '';
  const res = await aiService.coachReply(ctx, content, history);
  const reply = await repo('chatMessages').insert({ id: newId('cm'), sessionId: session.id, role: 'assistant', content: res.data + attachNote, attachments: [], createdAt: nowIso(), meta: res.meta });
  const title = session.title === 'New chat' ? content.slice(0, 48) : session.title;
  const updated = await repo('chatSessions').update(session.id, { updatedAt: nowIso(), title });
  return { session: updated, userMessage: userMsg, reply };
}
