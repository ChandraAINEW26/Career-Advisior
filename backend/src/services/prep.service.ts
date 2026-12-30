import { aiService } from '../ai/index.js';
import { certificationsFor, recommendResources } from '../ai/mock.js';
import { findSkills } from '../ai/text.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Rec } from '../types.js';
import { newId, nowIso, paginate } from '../utils.js';
import { getProfile, primaryResume } from './context.js';
import { logActivity } from './notification.service.js';
import { skillGapFor } from './profile.service.js';

export async function generatePlan(userId: string, role?: string) {
  const [profile, resume, reports, codeReports, resources] = await Promise.all([
    getProfile(userId), primaryResume(userId), repo('interviewReports').find((r) => r.userId === userId), repo('codingReports').find((r) => r.userId === userId), repo('learningResources').all(),
  ]);
  const target = role || profile.targetRole;
  const gap = await skillGapFor(userId, target);
  const sorted = reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { data: plan, meta } = await aiService.preparationPlan(profile, target, gap, sorted, codeReports, resources);
  const existing = await repo('preparationPlans').findOne((p) => p.userId === userId);
  const rec = { id: existing?.id || newId('pp'), userId, targetRole: target, experience: profile.experienceLevel, focusAreas: plan.focusAreas, weeks: plan.weeks, rationale: plan.rationale, basedOn: { resumeId: resume?.id || null, reportIds: sorted.slice(0, 3).map((r) => r.id) }, generatedAt: nowIso(), source: meta.mode };
  await repo('preparationPlans').replace(rec);
  await logActivity(userId, { type: 'plan', title: 'Preparation plan updated', subtitle: `${target} – focus: ${plan.focusAreas.slice(0, 2).join(', ')}`, link: '/interview-prep' });
  return rec;
}
export async function getPlan(userId: string) {
  const [profile, reports, codeReports] = await Promise.all([getProfile(userId), repo('interviewReports').find((r) => r.userId === userId), repo('codingReports').find((r) => r.userId === userId)]);
  let plan = await repo('preparationPlans').findOne((p) => p.userId === userId);
  if (!plan) plan = await generatePlan(userId);
  const resources = new Map((await repo('learningResources').all()).map((r) => [r.id, r]));
  const progress = new Map((await repo('learningProgress').find((p) => p.userId === userId)).map((p) => [p.resourceId, p.status]));
  const lastI = reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const lastC = codeReports.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return {
    ...plan, weeks: plan.weeks.map((w: any) => ({ ...w, resources: w.resourceIds.map((id: string) => resources.get(id)).filter(Boolean).map((r: any) => ({ ...r, progress: progress.get(r.id) || 'none' })) })),
    profile: { targetRole: plan.targetRole, experience: profile.experienceLevel, focusAreas: plan.focusAreas },
    performance: { interview: lastI ? { id: lastI.id, score: lastI.overallScore, grade: lastI.grade, at: lastI.createdAt, durationSec: lastI.durationSec } : null, code: lastC ? { id: lastC.id, score: lastC.score, grade: lastC.grade, at: lastC.createdAt, durationSec: lastC.durationSec } : null },
  };
}

export async function listResources(userId: string, q: { q?: string; topic?: string; technology?: string; level?: string; contributor?: string; type?: string; sort?: string; page?: number; pageSize?: number; recommendedOnly?: boolean }) {
  const [all, profile] = await Promise.all([repo('learningResources').all(), getProfile(userId)]);
  const gap = await skillGapFor(userId);
  const rec = new Set(recommendResources(gap.missing.map((m: any) => m.name), all, profile.targetRole, 8).map((r) => r.id));
  const facets = { topics: [...new Set(all.map((r) => r.topicArea))].sort(), technologies: [...new Set(all.map((r) => r.technology))].sort(), levels: [...new Set(all.map((r) => r.level))], contributors: [...new Set(all.map((r) => r.addedBy))].sort(), types: [...new Set(all.map((r) => r.type))] };
  const text = (q.q || '').toLowerCase();
  let items = all.filter((r) => (!text || `${r.title} ${r.topicArea} ${r.technology} ${r.addedBy}`.toLowerCase().includes(text)) && (!q.topic || r.topicArea === q.topic) && (!q.technology || r.technology === q.technology) && (!q.level || r.level === q.level) && (!q.contributor || r.addedBy === q.contributor) && (!q.type || r.type === q.type) && (!q.recommendedOnly || rec.has(r.id) || r.recommended));
  const sort = q.sort || 'latest';
  items = items.sort((a, b) => (sort === 'title' ? a.title.localeCompare(b.title) : sort === 'oldest' ? a.addedAt.localeCompare(b.addedAt) : b.addedAt.localeCompare(a.addedAt)));
  const progress = new Map((await repo('learningProgress').find((p) => p.userId === userId)).map((p) => [p.resourceId, p.status]));
  const pg = paginate(items, q.page || 1, q.pageSize || 10);
  return { ...pg, items: pg.items.map((r) => ({ ...r, recommended: rec.has(r.id) || r.recommended, progress: progress.get(r.id) || 'none' })), facets };
}
export async function addResource(userId: string, input: { title: string; topicArea: string; technology: string; level: string; type: string; url?: string; description?: string }, file?: { originalName: string; storedName: string; ext: string }) {
  if (!input.url && !file) throw badRequest('Provide a link or upload a file');
  const user = await repo('users').get(userId);
  const type = file ? (file.ext === '.pdf' ? 'PDF' : file.ext === '.docx' || file.ext === '.doc' ? 'Word (DOCX)' : 'Website') : input.type;
  return repo('learningResources').insert({ id: newId('lr'), title: input.title, topicArea: input.topicArea, technology: input.technology, level: input.level, type, kind: type === 'YouTube' ? 'video' : type === 'PDF' ? 'pdf' : type.startsWith('Word') ? 'doc' : 'web', suitableFor: input.technology, url: file ? `/api/prep/resources/file/${file.storedName}` : input.url, storedFile: file?.storedName || null, addedBy: user?.name.split(' ')[0] + ' ' + (user?.name.split(' ')[1]?.[0] || '') + '.', addedByUserId: userId, addedAt: nowIso(), recommended: false, durationMin: 0, description: input.description || '', tags: [input.topicArea, input.technology] });
}
export async function deleteResource(userId: string, id: string) {
  const r = await repo('learningResources').get(id);
  if (!r) throw notFound('Resource');
  if (r.addedByUserId !== userId) throw forbidden('You can only delete resources you uploaded');
  await repo('learningProgress').removeWhere((p) => p.resourceId === id);
  return repo('learningResources').remove(id);
}
export async function setProgress(userId: string, resourceId: string, status: 'none' | 'in_progress' | 'completed') {
  if (!(await repo('learningResources').get(resourceId))) throw notFound('Resource');
  const ex = await repo('learningProgress').findOne((p) => p.userId === userId && p.resourceId === resourceId);
  if (status === 'none') { if (ex) await repo('learningProgress').remove(ex.id); return { resourceId, status }; }
  await repo('learningProgress').replace({ id: ex?.id || newId('lp'), userId, resourceId, status, updatedAt: nowIso() });
  return { resourceId, status };
}

/** Learning & Upskilling: skill gap + roadmap + recommended resources + tracked progress. */
export async function learning(userId: string, role?: string) {
  const [profile, all] = await Promise.all([getProfile(userId), repo('learningResources').all()]);
  const target = role || profile.targetRole;
  const gap = await skillGapFor(userId, target);
  const rec = recommendResources(gap.missing.map((m: any) => m.name), all, target, 9);
  const progress = await repo('learningProgress').find((p) => p.userId === userId);
  const done = new Set(progress.filter((p) => p.status === 'completed').map((p) => p.resourceId));
  return { role: target, readiness: gap.readiness, matched: gap.matched, missing: gap.missing, roadmap: gap.roadmap, recommended: rec.map((r) => ({ ...r, progress: progress.find((p) => p.resourceId === r.id)?.status || 'none' })), completedCount: done.size, certifications: certificationsFor(gap.role), roles: (await repo('careerRoadmaps').all()).map((r) => r.role) };
}
/** Study guide for one skill gap. */
export async function skillGuide(userId: string, skill: string, role?: string) {
  const target = role || (await getProfile(userId)).targetRole;
  const [gap, bank, all] = await Promise.all([skillGapFor(userId, target), repo('interviewQuestions').all(), repo('learningResources').all()]);
  const s = skill.toLowerCase();
  const questions = bank.filter((q) => `${q.topic} ${q.question}`.toLowerCase().includes(s)).slice(0, 4).map((q) => q.question as string);
  const res = await aiService.skillGuide(skill, target, gap.matched, questions);
  const resources = all.filter((r) => `${r.title} ${r.topicArea} ${r.technology} ${(r.tags || []).join(' ')}`.toLowerCase().includes(s)).slice(0, 4).map((r) => ({ id: r.id, title: r.title, url: r.url, type: r.type, level: r.level }));
  return { skill, role: target, ...res.data, resources, meta: res.meta };
}
/** Records a skill the student says they have learned, which updates readiness, job matching and the coach. */
export async function addSkill(userId: string, skill: string, level: number) {
  const profile = await getProfile(userId);
  const name = (await findSkills(skill)).find((k) => k.toLowerCase() === skill.toLowerCase()) || skill;
  const skills = [...profile.skills.filter((x: any) => x.name.toLowerCase() !== name.toLowerCase()), { name, level }];
  await repo('studentProfiles').update(profile.id, { skills, updatedAt: nowIso() });
  await logActivity(userId, { type: 'plan', title: 'Skill added', subtitle: name, link: '/learning' });
  return { skills };
}
export type { Rec };
