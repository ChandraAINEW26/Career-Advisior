import { aiService } from '../ai/index.js';
import { extractText } from '../ai/extract.js';
import { recommendResources } from '../ai/mock.js';
import { parseResume } from '../ai/resumeParser.js';
import { forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Rec } from '../types.js';
import { newId, nowIso } from '../utils.js';
import { getPrefs, getProfile, matchingProfile, primaryResume } from './context.js';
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
export async function addAttachment(userId: string, f: { originalName: string; storedName: string; size: number; ext: string; buffer: Buffer }) {
  const text = await extractText(f.buffer, f.ext);
  const { text: _text, ...rest } = await repo('coachAttachments').insert({ id: newId('att'), userId, name: f.originalName, storedName: f.storedName, size: f.size, ext: f.ext, text, createdAt: nowIso() });
  return { ...rest, readable: !!text };
}

async function buildContext(userId: string) {
  const [profile, prefs, resume, gap, reports, codeReports, resources, jobs, companies] = await Promise.all([
    getProfile(userId), getPrefs(userId), primaryResume(userId), skillGapFor(userId),
    repo('interviewReports').find((r) => r.userId === userId), repo('codingReports').find((r) => r.userId === userId),
    repo('learningResources').all(), repo('jobs').all(), repo('companies').all(),
  ]);
  const cm = new Map(companies.map((c) => [c.id, c]));
  const match = await matchingProfile(userId);
  const topJobs = jobs.map((j) => ({ title: j.title, company: cm.get(j.companyId)?.name, location: j.location.city, matchScore: scoreJob(match, prefs, j) })).sort((a, b) => b.matchScore - a.matchScore).slice(0, 5);
  const ats = resume ? (await aiService.analyzeResume(resume.sections, resume.targetRole || profile.targetRole)).data : undefined;
  return { profile, prefs, resume, ats, gap, topJobs, resources: recommendResources(gap.missing.map((m: any) => m.name), resources, profile.targetRole, 4), reports: reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), codeReports, roleName: profile.targetRole };
}

/** Without a live model, a file still gets a real rule-based check: a job description is compared, a resume is scored. */
async function describeFile(f: { name: string; text: string }, ctx: { resume?: Rec; roleName: string }): Promise<string> {
  if (!f.text) return `I couldn't read any text in **${f.name}**. Try a text-based PDF, DOCX or TXT file.`;
  if (/responsibilit|requirements|we are looking for|job description|qualifications required/i.test(f.text)) {
    if (!ctx.resume) return `**${f.name}** looks like a job description. Create a resume first and I can compare the two.`;
    const c = (await aiService.compareJd(ctx.resume.sections, f.text)).data;
    return `**${f.name}** looks like a job description. Your primary resume is a **${c.matchScore}% match** (${c.label}).\n\n- Matched: ${c.matched.join(', ') || 'none'}\n- Missing: ${c.missing.join(', ') || 'none'}\n\nPaste it into **Resume Builder → Tailor Resume** to create a version for this job.`;
  }
  const r = (await aiService.analyzeResume(await parseResume(f.text), ctx.roleName)).data;
  return `I read **${f.name}** as a resume for **${ctx.roleName}**: **${r.score}/100** (${r.grade}).\n\n- Skills found: ${r.found.join(', ') || 'none from the role requirements'}\n- Missing: ${r.missing.slice(0, 6).join(', ') || 'none'}\n${r.issues.slice(0, 4).map((i) => `- ${i}`).join('\n')}\n\nUpload it in **Resume Builder** to edit and improve it.`;
}

export async function sendMessage(userId: string, sessionId: string | undefined, content: string, attachmentIds: string[] = []) {
  const session = sessionId ? await ownSession(userId, sessionId) : await createSession(userId, content.slice(0, 48));
  const files = (await Promise.all(attachmentIds.map((id) => repo('coachAttachments').get(id)))).filter((a): a is Rec => !!a && a.userId === userId);
  const attachments = files.map((a) => ({ id: a.id, name: a.name, size: a.size }));
  const past = (await listMessages(userId, session.id)).slice(-12);
  // Files from earlier turns stay available, so "what about the second section?" still works.
  const history = await Promise.all(past.map(async (m) => {
    const old = m.role === 'user' ? (await Promise.all((m.attachments || []).map((a: any) => repo('coachAttachments').get(a.id)))).filter((a) => a?.text) : [];
    return { role: m.role as 'user' | 'assistant', content: m.content + old.map((a) => `\n\n[Attached file: ${a!.name}]\n${a!.text.slice(0, 6000)}`).join('') };
  }));
  const userMsg = await repo('chatMessages').insert({ id: newId('cm'), sessionId: session.id, role: 'user', content, attachments, createdAt: nowIso(), meta: null });
  const ctx = { ...(await buildContext(userId)), attachments: files.map((a) => ({ name: a.name as string, text: (a.text || '') as string })) };
  const res = await aiService.coachReply(ctx, content, history);
  if (res.meta.simulated && files.length) res.data = (await Promise.all(ctx.attachments.map((a) => describeFile(a, ctx)))).join('\n\n');
  const reply = await repo('chatMessages').insert({ id: newId('cm'), sessionId: session.id, role: 'assistant', content: res.data, attachments: [], createdAt: nowIso(), meta: res.meta });
  const title = session.title === 'New chat' ? content.slice(0, 48) : session.title;
  const updated = await repo('chatSessions').update(session.id, { updatedAt: nowIso(), title });
  return { session: updated, userMessage: userMsg, reply };
}
