import { aiService } from '../ai/index.js';
import { findSkills, resumeText } from '../ai/text.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Rec } from '../types.js';
import { newId, nowIso } from '../utils.js';
import { getProfile, primaryResume } from './context.js';
import { logActivity, notify } from './notification.service.js';

const DEFAULT_ORDER = ['Header', 'Professional Summary', 'Work Experience', 'Education', 'Key Skills', 'Projects', 'Internships', 'Certifications', 'Website & Social Media', 'Languages'];
export const emptySections = (profile?: Rec) => ({
  personal: { fullName: profile?.fullName || '', headline: profile?.targetRole || '', email: profile?.email || '', phone: profile?.phone || '', location: profile?.location || '', linkedin: profile?.linkedin || '', github: profile?.github || '', portfolio: profile?.portfolio || '' },
  summary: '', experience: [], education: [], skills: [], projects: [], internships: [], certifications: [], languages: [], links: [],
});

async function own(userId: string, id: string): Promise<Rec> {
  const r = await repo('resumes').get(id);
  if (!r) throw notFound('Resume');
  if (r.userId !== userId) throw forbidden();
  return r;
}
export const sectionStatus = (s: any) => ({
  'Personal Details': !!(s.personal?.fullName && s.personal?.email), Education: s.education?.length > 0, 'Work Experience': s.experience?.length > 0, 'Key Skills': s.skills?.length > 0, Projects: s.projects?.length > 0,
  Internships: s.internships?.length > 0, Certifications: s.certifications?.length > 0, 'Website or Social Media': !!(s.personal?.linkedin || s.personal?.github || s.personal?.portfolio), Languages: s.languages?.length > 0,
});

export async function listResumes(userId: string) {
  const rs = (await repo('resumes').find((r) => r.userId === userId)).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || b.updatedAt.localeCompare(a.updatedAt));
  return rs.map((r) => ({ ...r, sectionStatus: sectionStatus(r.sections) }));
}
export async function getResume(userId: string, id: string): Promise<Rec> {
  const r = await own(userId, id);
  return { ...r, sectionStatus: sectionStatus(r.sections) };
}
export async function createResume(userId: string, input: { title?: string; targetRole?: string; fromProfile?: boolean; sections?: any }) {
  const profile = await getProfile(userId);
  const sections = input.sections || emptySections(profile);
  if (input.fromProfile) {
    sections.skills = profile.skills.map((s: any) => s.name);
    sections.education = profile.education.map((e: any) => ({ id: e.id, degree: e.degree, institution: e.institution, start: String(e.startYear), end: String(e.endYear), grade: e.grade }));
    sections.projects = profile.projects.map((p: any) => ({ id: p.id, name: p.name, description: p.description, tech: p.tech, link: p.link }));
    sections.experience = profile.internships.map((i: any) => ({ id: i.id, title: i.role, company: i.company, location: '', start: i.startDate, end: i.endDate, current: false, bullets: [i.description] }));
    sections.certifications = profile.certifications.map((c: any) => ({ id: c.id, name: c.name, issuer: c.issuer, year: String(c.year) }));
    sections.languages = profile.languages;
  }
  const role = input.targetRole || profile.targetRole;
  const title = (input.title || `${profile.fullName.replace(/\s+/g, '_')}_Resume`).slice(0, 80);
  const first = (await repo('resumes').count((r) => r.userId === userId)) === 0;
  const ats = (await aiService.analyzeResume(sections, role)).data;
  const r = await repo('resumes').insert({ id: newId('res'), userId, title, fileName: `${title}.pdf`, type: 'built', template: 'modern', isPrimary: first, targetRole: role, sections, sectionOrder: DEFAULT_ORDER, atsScore: ats.score, tailoredFor: null, createdAt: nowIso(), updatedAt: nowIso() });
  await logActivity(userId, { type: 'resume', title: 'Resume created', subtitle: title, link: '/resume-builder' });
  return r;
}
export async function updateResume(userId: string, id: string, patch: Rec) {
  const r = await own(userId, id);
  const next: Rec = { ...r };
  for (const k of ['title', 'targetRole', 'sections', 'template', 'sectionOrder']) if (patch[k] !== undefined) next[k] = patch[k];
  if (patch.title) next.fileName = r.type === 'uploaded' ? r.fileName : `${patch.title}.pdf`;
  next.updatedAt = nowIso();
  next.atsScore = (await aiService.analyzeResume(next.sections, next.targetRole || '')).data.score;
  const saved = await repo('resumes').update(id, next);
  return { ...saved!, sectionStatus: sectionStatus(saved!.sections) };
}
export async function deleteResume(userId: string, id: string) {
  const r = await own(userId, id);
  const used = await repo('jobApplications').count((a) => a.resumeId === id && !['Withdrawn', 'Not Selected', 'Selected'].includes(a.status));
  if (used) throw badRequest(`This resume is attached to ${used} active application(s) and cannot be deleted`);
  await repo('resumes').remove(id);
  if (r.isPrimary) { const next = (await repo('resumes').find((x) => x.userId === userId))[0]; if (next) await repo('resumes').update(next.id, { isPrimary: true }); }
  return true;
}
export async function duplicateResume(userId: string, id: string) {
  const r = await own(userId, id);
  return repo('resumes').insert({ ...r, id: newId('res'), title: `${r.title}_Copy`, fileName: `${r.title}_Copy.pdf`, isPrimary: false, createdAt: nowIso(), updatedAt: nowIso() });
}
export async function setPrimary(userId: string, id: string): Promise<Rec> {
  await own(userId, id);
  for (const r of await repo('resumes').find((x) => x.userId === userId)) await repo('resumes').update(r.id, { isPrimary: r.id === id });
  return getResume(userId, id);
}
/** Stores an uploaded resume. Text is extracted when readable; structured parsing is simulated using the student profile. */
export async function createFromUpload(userId: string, f: { originalName: string; ext: string; storedName: string; buffer: Buffer }) {
  const profile = await getProfile(userId);
  const printable = f.ext === '.txt' || f.ext === '.md' ? f.buffer.toString('utf8') : (f.buffer.toString('latin1').match(/[A-Za-z][A-Za-z0-9 ,.@+#/()-]{8,}/g) || []).join(' ').slice(0, 8000);
  const base = await createResume(userId, { title: f.originalName.replace(/\.[^.]+$/, ''), fromProfile: true });
  const foundSkills = await findSkills(printable);
  const sections = { ...base.sections, skills: [...new Set([...base.sections.skills, ...foundSkills])] };
  const ats = (await aiService.analyzeResume(sections, profile.targetRole)).data;
  const saved = await repo('resumes').update(base.id, { type: 'uploaded', fileName: f.originalName, storedFile: f.storedName, rawText: printable.slice(0, 5000), sections, atsScore: ats.score, parsing: { mode: 'simulated', note: 'File stored. Structured fields were pre-filled from your profile and skills detected in the file text.' } });
  await notify(userId, { type: 'resume', title: 'Resume uploaded', message: `${f.originalName} was uploaded. ATS score: ${ats.score}/100.`, link: '/resume-builder' });
  return saved!;
}

// ---------- ATS / tailoring / comparison ----------
async function jdFrom(userId: string, input: { jobId?: string; jdText?: string }) {
  if (input.jdText && input.jdText.trim().length >= 20) return { text: input.jdText, job: undefined as Rec | undefined, title: 'Custom job description' };
  if (input.jobId) {
    const job = await repo('jobs').get(input.jobId);
    if (!job) throw notFound('Job');
    return { text: `${job.title}\n${job.description}\nKey Responsibilities:\n${job.responsibilities.join('\n')}\nRequirements:\n${job.requirements.join('\n')}\nSkills: ${job.skills.join(', ')}`, job, title: job.title };
  }
  throw badRequest('Provide a job description (min 20 characters) or a jobId');
}
export async function analyze(userId: string, id: string, input: { jobId?: string; jdText?: string } = {}) {
  const r = await own(userId, id);
  const jd = input.jdText || input.jobId ? await jdFrom(userId, input) : null;
  const res = await aiService.analyzeResume(r.sections, r.targetRole || '', jd?.text);
  if (!jd) {
    await repo('resumes').update(id, { atsScore: res.data.score });
    await repo('atsAnalysis').insert({ id: newId('ats'), resumeId: id, userId, ...res.data, analyzedAt: nowIso(), source: res.meta.mode });
  }
  return { ...res.data, meta: res.meta };
}
export async function compare(userId: string, id: string, input: { jobId?: string; jdText?: string }) {
  const r = await own(userId, id);
  const jd = await jdFrom(userId, input);
  const res = await aiService.compareJd(r.sections, jd.text, r.targetRole);
  const rec = await repo('jobDescriptionMatches').insert({ id: newId('jdm'), userId, resumeId: id, jobId: jd.job?.id || null, jdTitle: jd.title, jdText: jd.text.slice(0, 4000), ...res.data, createdAt: nowIso(), source: res.meta.mode });
  const similar = (await repo('jobs').all()).filter((j) => j.id !== jd.job?.id && j.skills.filter((s: string) => res.data.matched.includes(s)).length >= 2).slice(0, 3);
  const companies = await repo('companies').all();
  return { ...res.data, id: rec.id, jdTitle: jd.title, keywordTotal: res.data.matched.length + res.data.missing.length, meta: res.meta, similarJobs: similar.map((j) => ({ id: j.id, title: j.title, company: companies.find((c) => c.id === j.companyId), location: j.location, skills: j.skills })) };
}
/** Creates a tailored copy of a resume: regenerates the summary and adds selected keywords. Original is untouched. */
export async function tailor(userId: string, id: string, input: { jobId?: string; jdText?: string; keywords?: string[]; regenerateSummary?: boolean; title?: string }) {
  const r = await own(userId, id);
  const jd = await jdFrom(userId, input);
  const profile = await getProfile(userId);
  const before = await aiService.compareJd(r.sections, jd.text, r.targetRole);
  const role = jd.job?.role || jd.title;
  const sections = structuredClone(r.sections);
  const add = (input.keywords ?? before.data.missing).filter((k) => before.data.missing.includes(k));
  sections.skills = [...new Set([...(sections.skills || []), ...add])];
  let meta = before.meta;
  if (input.regenerateSummary !== false) { const s = await aiService.generateSummary(profile, role, sections); sections.summary = s.data; meta = s.meta; }
  const after = await aiService.compareJd(sections, jd.text, role);
  const ats = (await aiService.analyzeResume(sections, role, jd.text)).data;
  const title = (input.title || `${r.title.replace(/_Tailored.*$/, '')}_Tailored_${role.replace(/[^\w]+/g, '_')}`).slice(0, 80);
  const saved = await repo('resumes').insert({ ...r, id: newId('res'), title, fileName: `${title}.pdf`, type: 'built', isPrimary: false, targetRole: role, sections, atsScore: ats.score, tailoredFor: { jobId: jd.job?.id || null, title: jd.title }, createdAt: nowIso(), updatedAt: nowIso() });
  await logActivity(userId, { type: 'resume', title: 'Resume tailored', subtitle: `${title} (match ${before.data.matchScore}% → ${after.data.matchScore}%)`, link: '/resume-builder' });
  return { resume: saved, before: before.data.matchScore, after: after.data.matchScore, addedKeywords: add, atsScore: ats.score, meta };
}

// ---------- AI helpers ----------
export async function aiSummary(userId: string, id: string, role?: string) {
  const r = await own(userId, id);
  const profile = await getProfile(userId);
  return aiService.generateSummary(profile, role || r.targetRole || profile.targetRole, r.sections);
}
export async function aiBullets(userId: string, id: string, bullets?: string[]) {
  const r = await own(userId, id);
  const list = bullets?.length ? bullets : [...(r.sections.experience || []).flatMap((e: any) => e.bullets || []), ...(r.sections.projects || []).map((p: any) => p.description)].filter(Boolean).slice(0, 6);
  if (!list.length) throw badRequest('No bullets to rewrite. Add experience or project details first.');
  return aiService.rewriteBullets(list, r.targetRole || 'Software Engineer');
}
export async function aiExtractSkills(userId: string, input: { jobId?: string; jdText?: string }, id?: string) {
  const jd = await jdFrom(userId, input);
  const skills = await findSkills(jd.text);
  let missing = skills;
  if (id) { const r = await own(userId, id); const have = new Set(await findSkills(resumeText(r.sections))); missing = skills.filter((s) => !have.has(s)); }
  return { skills, missing };
}
export async function aiCoverLetter(userId: string, id: string, input: { jobId?: string; save?: boolean }) {
  const r = await own(userId, id);
  const profile = await getProfile(userId);
  const job = input.jobId ? await repo('jobs').get(input.jobId) : undefined;
  const company = job ? await repo('companies').get(job.companyId) : undefined;
  const res = await aiService.coverLetter(profile, job || { title: r.targetRole, skills: r.sections.skills }, company);
  let saved;
  if (input.save) saved = await repo('coverLetters').insert({ id: newId('cl'), userId, resumeId: id, jobId: job?.id || null, title: `Cover Letter – ${job?.title || r.targetRole}`, content: res.data, updatedAt: nowIso() });
  return { content: res.data, meta: res.meta, saved };
}

// ---------- Cover letters ----------
export const listCoverLetters = (userId: string) => repo('coverLetters').find((c) => c.userId === userId);
export async function saveCoverLetter(userId: string, input: Rec) {
  if (input.id) {
    const c = await repo('coverLetters').get(input.id);
    if (!c || c.userId !== userId) throw notFound('Cover letter');
    return repo('coverLetters').update(c.id, { title: input.title ?? c.title, content: input.content ?? c.content, updatedAt: nowIso() });
  }
  return repo('coverLetters').insert({ id: newId('cl'), userId, resumeId: input.resumeId || null, jobId: input.jobId || null, title: input.title || 'Untitled Cover Letter', content: input.content || '', updatedAt: nowIso() });
}
export async function deleteCoverLetter(userId: string, id: string) {
  const c = await repo('coverLetters').get(id);
  if (!c || c.userId !== userId) throw notFound('Cover letter');
  return repo('coverLetters').remove(id);
}
export function exportText(r: Rec): string {
  const s = r.sections; const p = s.personal;
  const L: string[] = [p.fullName.toUpperCase(), [p.headline, p.email, p.phone, p.location].filter(Boolean).join(' | '), [p.linkedin, p.github, p.portfolio].filter(Boolean).join(' | '), ''];
  if (s.summary) L.push('PROFESSIONAL SUMMARY', s.summary, '');
  if (s.experience?.length) { L.push('WORK EXPERIENCE'); s.experience.forEach((e: any) => L.push(`${e.title}, ${e.company} (${e.start} – ${e.current ? 'Present' : e.end})`, ...e.bullets.map((b: string) => `  • ${b}`))); L.push(''); }
  if (s.education?.length) { L.push('EDUCATION'); s.education.forEach((e: any) => L.push(`${e.degree}, ${e.institution} (${e.start} – ${e.end}) ${e.grade || ''}`)); L.push(''); }
  if (s.skills?.length) L.push('KEY SKILLS', s.skills.join(', '), '');
  if (s.projects?.length) { L.push('PROJECTS'); s.projects.forEach((e: any) => L.push(`${e.name}: ${e.description} [${(e.tech || []).join(', ')}]`)); L.push(''); }
  if (s.certifications?.length) { L.push('CERTIFICATIONS'); s.certifications.forEach((c: any) => L.push(`${c.name} – ${c.issuer} (${c.year})`)); }
  return L.join('\n');
}
export { primaryResume };
