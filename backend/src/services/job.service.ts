import { badRequest, conflict, forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Rec } from '../types.js';
import { clamp, newId, nowIso, paginate } from '../utils.js';
import { getPrefs, matchingProfile, primaryResume, weeklyUsage } from './context.js';
import { logActivity, notify } from './notification.service.js';

const INR = { INR: 1, GBP: 105, EUR: 90, CAD: 62, SGD: 62, AED: 23, USD: 83, AUD: 55 } as Record<string, number>;
export const salaryInr = (j: Rec) => ({ min: j.salary.inrMin ?? j.salary.min * (INR[j.salary.currency] || 1), max: j.salary.inrMax ?? j.salary.max * (INR[j.salary.currency] || 1) });

export function scoreJob(profile: Rec, prefs: Rec, job: Rec): number {
  const have = new Map<string, number>(profile.skills.map((s: any) => [s.name.toLowerCase(), s.level]));
  const req: string[] = job.skills;
  const overlap = req.reduce((s, k) => s + (have.has(k.toLowerCase()) ? 0.6 + 0.08 * (have.get(k.toLowerCase()) || 0) : 0), 0) / Math.max(req.length, 1);
  let raw = Math.min(1, overlap) * 52;
  const roles: string[] = [profile.targetRole, ...(prefs.roles || [])].map((r) => r.toLowerCase());
  if (roles.some((r) => r === job.role.toLowerCase() || job.title.toLowerCase().includes(r))) raw += 22;
  else if (roles.some((r) => r.split(' ').some((w: string) => w.length > 4 && job.role.toLowerCase().includes(w)))) raw += 12;
  if ((prefs.locations || []).some((l: string) => l.toLowerCase() === job.location.city.toLowerCase()) || job.location.city === 'Remote') raw += 9;
  else if (job.location.region === 'Abroad' && prefs.openToAbroad) raw += 6;
  raw += job.experience === 'Fresher' || job.experience === 'Intern' ? 9 : 2;
  const s = salaryInr(job);
  if (s.max >= (prefs.salaryMin || 0)) raw += 5;
  if ((prefs.jobTypes || []).includes(job.type)) raw += 3;
  return Math.round(clamp(raw, 30, 98));
}

export interface JobQuery { tab?: string; q?: string; location?: string; role?: string; type?: string; experience?: string; workMode?: string; salaryMin?: number; salaryMax?: number; skill?: string; sort?: string; page?: number; pageSize?: number; minMatch?: number }

async function context(userId: string) {
  const [profile, prefs, companies, saved, apps] = await Promise.all([
    matchingProfile(userId), getPrefs(userId), repo('companies').all(), repo('savedJobs').find((s) => s.userId === userId), repo('jobApplications').find((a) => a.userId === userId),
  ]);
  const cmap = new Map(companies.map((c) => [c.id, c]));
  const savedSet = new Set(saved.map((s) => s.jobId));
  const appMap = new Map<string, Rec>();
  apps.filter((a) => a.status !== 'Withdrawn' || true).sort((a, b) => a.appliedAt.localeCompare(b.appliedAt)).forEach((a) => appMap.set(a.jobId, a));
  return { profile, prefs, cmap, savedSet, appMap };
}
const view = (c: Awaited<ReturnType<typeof context>>, j: Rec): Rec => {
  const a = c.appMap.get(j.id);
  return { ...j, company: c.cmap.get(j.companyId), matchScore: scoreJob(c.profile, c.prefs, j), saved: c.savedSet.has(j.id), application: a ? { id: a.id, status: a.status, appliedVia: a.appliedVia, appliedAt: a.appliedAt } : null, salaryInr: salaryInr(j) };
};

export async function listJobs(userId: string, q: JobQuery) {
  const c = await context(userId);
  const all = (await repo('jobs').all()).filter((j) => j.status === 'open').map((j) => view(c, j));
  const text = (q.q || '').toLowerCase().trim();
  const base = all.filter((j) => {
    if (text && !`${j.title} ${j.company?.name} ${j.skills.join(' ')} ${j.location.city}`.toLowerCase().includes(text)) return false;
    if (q.location && !`${j.location.city} ${j.location.country}`.toLowerCase().includes(q.location.toLowerCase())) return false;
    if (q.role && !(j.role.toLowerCase().includes(q.role.toLowerCase()) || j.title.toLowerCase().includes(q.role.toLowerCase()))) return false;
    if (q.type && j.type !== q.type) return false;
    if (q.experience && j.experience !== q.experience) return false;
    if (q.workMode && j.workMode !== q.workMode) return false;
    if (q.salaryMin && j.salaryInr.max < q.salaryMin) return false;
    if (q.salaryMax && j.salaryInr.min > q.salaryMax) return false;
    if (q.skill && !j.skills.some((s: string) => s.toLowerCase() === q.skill!.toLowerCase())) return false;
    if (q.minMatch && j.matchScore < q.minMatch) return false;
    return true;
  });
  const counts = {
    foryou: base.filter((j) => j.matchScore >= 70).length,
    india: base.filter((j) => j.location.region === 'India').length,
    abroad: base.filter((j) => j.location.region === 'Abroad').length,
    saved: base.filter((j) => j.saved).length,
    auto: base.filter((j) => j.application?.appliedVia === 'auto').length,
  };
  const tab = q.tab || 'foryou';
  let items = base.filter((j) => (tab === 'foryou' ? j.matchScore >= 70 : tab === 'india' ? j.location.region === 'India' : tab === 'abroad' ? j.location.region === 'Abroad' : tab === 'saved' ? j.saved : tab === 'auto' ? j.application?.appliedVia === 'auto' : true));
  const sort = q.sort || (tab === 'foryou' ? 'match' : 'recent');
  items = items.sort((a, b) => sort === 'match' ? b.matchScore - a.matchScore : sort === 'salary' ? b.salaryInr.max - a.salaryInr.max : b.postedAt.localeCompare(a.postedAt));
  return { ...paginate(items, q.page || 1, q.pageSize || 10), counts, tab };
}

export async function getJob(userId: string, id: string) {
  const c = await context(userId);
  const job = await repo('jobs').get(id);
  if (!job) throw notFound('Job');
  const v = view(c, job);
  const resume = await primaryResume(userId);
  const resumeSkills = new Set((resume?.sections?.skills || []).map((s: string) => s.toLowerCase()));
  const mySkills = new Set<string>(c.profile.skills.map((s: any) => s.name.toLowerCase()));
  const similar = (await repo('jobs').find((j) => j.id !== id && j.role === job.role)).slice(0, 4).map((j) => view(c, j));
  return { ...v, skillMatch: job.skills.map((s: string) => ({ name: s, have: mySkills.has(s.toLowerCase()) || resumeSkills.has(s.toLowerCase()) })), similar };
}

export async function toggleSave(userId: string, jobId: string, save: boolean) {
  if (!(await repo('jobs').get(jobId))) throw notFound('Job');
  const existing = await repo('savedJobs').findOne((s) => s.userId === userId && s.jobId === jobId);
  if (save && !existing) await repo('savedJobs').insert({ id: newId('sj'), userId, jobId, savedAt: nowIso() });
  if (!save && existing) await repo('savedJobs').remove(existing.id);
  return { jobId, saved: save };
}

export async function applyToJob(userId: string, input: { jobId: string; resumeId?: string; coverLetterId?: string; tailored?: boolean; via?: 'manual' | 'auto' }) {
  const job = await repo('jobs').get(input.jobId);
  if (!job) throw notFound('Job');
  if (job.status !== 'open') throw badRequest('This job is no longer accepting applications');
  const existing = await repo('jobApplications').findOne((a) => a.userId === userId && a.jobId === job.id && a.status !== 'Withdrawn');
  if (existing) throw conflict('You have already applied to this job');
  const { used, limit } = await weeklyUsage(userId);
  if (used >= limit) throw badRequest(`Weekly application limit reached (${used}/${limit}). It resets on Monday.`);
  let resumeId = input.resumeId;
  if (resumeId) { const r = await repo('resumes').get(resumeId); if (!r || r.userId !== userId) throw forbidden('Resume not found'); }
  else resumeId = (await primaryResume(userId))?.id;
  if (!resumeId) throw badRequest('Create or upload a resume before applying');
  const [profile, prefs, company] = await Promise.all([matchingProfile(userId), getPrefs(userId), repo('companies').get(job.companyId)]);
  const at = nowIso();
  const app = await repo('jobApplications').insert({
    id: newId('app'), userId, jobId: job.id, companyId: job.companyId, resumeId, coverLetterId: input.coverLetterId || null, status: 'Applied', appliedVia: input.via || 'manual', appliedAt: at, updatedAt: at,
    nextStep: 'Awaiting update', matchScore: scoreJob(profile, prefs, job), tailored: !!input.tailored, timeline: [{ status: 'Applied', at, note: input.via === 'auto' ? 'Auto applied (simulated) using saved preferences' : 'Applied from Job Discovery' }], interviewEventId: null, notes: '',
  });
  await repo('jobs').update(job.id, { applicants: (job.applicants || 0) + 1 });
  await logActivity(userId, { type: 'application', title: 'Application submitted', subtitle: `${job.title} – ${company?.name}`, link: '/applications' });
  await notify(userId, { type: 'application', title: 'Application submitted', message: `Your application for ${job.title} at ${company?.name} was submitted.`, link: '/applications' });
  return app;
}

/** Simulated Auto Apply: records applications inside the platform only. No external submission is made. */
export async function autoApply(userId: string, jobIds: string[]) {
  const applied: Rec[] = [];
  const skipped: { jobId: string; reason: string }[] = [];
  for (const jobId of jobIds) {
    try { applied.push(await applyToJob(userId, { jobId, via: 'auto' })); }
    catch (e: any) { skipped.push({ jobId, reason: e.message || 'Failed' }); }
  }
  if (applied.length) await notify(userId, { type: 'application', title: 'Auto Apply completed (simulated)', message: `${applied.length} application(s) were recorded using your saved preferences.`, link: '/applications' });
  return { applied, skipped, simulated: true, note: 'Auto Apply is simulated: applications are tracked in this platform and are not submitted to external job boards.' };
}

// ---------- Applications ----------
/** Applications to outside adverts carry their own job details instead of pointing at a stored job. */
export function externalJob(a: Rec): { job: Rec; company: Rec } | undefined {
  if (!a.external) return undefined;
  const e = a.external;
  return { job: { id: a.jobId, title: e.title, location: { city: e.location || 'Location not stated', country: '' }, url: e.url }, company: { id: '', name: e.company, logoText: e.company.slice(0, 1).toUpperCase(), logoColor: '#6C47EA' } };
}
async function jobAndCompany(a: Rec): Promise<[Rec | undefined, Rec | undefined]> {
  const x = externalJob(a);
  return x ? [x.job, x.company] : Promise.all([repo('jobs').get(a.jobId), repo('companies').get(a.companyId)]);
}
const IN_PROGRESS = ['Applied', 'In Review', 'Assessment Sent'];
const COMPLETED = ['Selected', 'Not Selected', 'Withdrawn'];
export async function listApplications(userId: string, q: { q?: string; status?: string; company?: string; location?: string; sort?: string; page?: number; pageSize?: number }) {
  const [apps, jobs, companies] = await Promise.all([repo('jobApplications').find((a) => a.userId === userId), repo('jobs').all(), repo('companies').all()]);
  const jm = new Map(jobs.map((j) => [j.id, j]));
  const cm = new Map(companies.map((c) => [c.id, c]));
  const rows: Rec[] = apps.map((a): Rec => ({ ...a, job: jm.get(a.jobId), company: cm.get(a.companyId), ...externalJob(a) }));
  const stats = {
    total: rows.length,
    inProgress: rows.filter((r) => IN_PROGRESS.includes(r.status)).length,
    interviewScheduled: rows.filter((r) => r.status === 'Interview Scheduled').length,
    completed: rows.filter((r) => COMPLETED.includes(r.status)).length,
    byStatus: Object.fromEntries(['Applied', 'In Review', 'Assessment Sent', 'Interview Scheduled', 'Selected', 'Not Selected', 'Withdrawn'].map((s) => [s, rows.filter((r) => r.status === s).length])),
  };
  const text = (q.q || '').toLowerCase();
  let items = rows.filter((r) => (!text || `${r.job?.title} ${r.company?.name} ${r.job?.location?.city}`.toLowerCase().includes(text)) && (!q.status || r.status === q.status) && (!q.company || r.company?.name === q.company) && (!q.location || r.job?.location?.city === q.location));
  items = items.sort((a, b) => (q.sort === 'oldest' ? a.appliedAt.localeCompare(b.appliedAt) : q.sort === 'match' ? (b.matchScore ?? 0) - (a.matchScore ?? 0) : b.appliedAt.localeCompare(a.appliedAt)));
  const facets = { companies: [...new Set(rows.map((r) => r.company?.name))].filter(Boolean).sort(), locations: [...new Set(rows.map((r) => r.job?.location?.city))].filter(Boolean).sort() };
  return { ...paginate(items, q.page || 1, q.pageSize || 10), stats, facets };
}
export async function getApplication(userId: string, id: string) {
  const a = await repo('jobApplications').get(id);
  if (!a || a.userId !== userId) throw notFound('Application');
  const [[job, company], event] = await Promise.all([jobAndCompany(a), a.interviewEventId ? repo('calendarEvents').get(a.interviewEventId) : undefined]);
  return { ...a, job, company, event };
}
export const APPLICATION_STATUSES = ['Applied', 'In Review', 'Assessment Sent', 'Interview Scheduled', 'Selected', 'Not Selected', 'Withdrawn'];
export async function updateApplicationStatus(userId: string, id: string, status: string, note = '') {
  const a = await repo('jobApplications').get(id);
  if (!a || a.userId !== userId) throw notFound('Application');
  if (!APPLICATION_STATUSES.includes(status)) throw badRequest('Invalid status');
  const [job, company] = await jobAndCompany(a);
  const nextStep: Record<string, string> = { Applied: 'Awaiting update', 'In Review': 'Shortlisting in progress', 'Assessment Sent': 'Complete the assessment', 'Interview Scheduled': a.nextStep, Selected: 'Review offer letter', 'Not Selected': '–', Withdrawn: 'Application withdrawn' };
  const at = nowIso();
  const upd = await repo('jobApplications').update(id, { status, updatedAt: at, nextStep: nextStep[status] || a.nextStep, timeline: [...a.timeline, { status, at, note }] });
  if (status === 'Withdrawn' && a.interviewEventId) await repo('calendarEvents').update(a.interviewEventId, { status: 'cancelled' });
  await notify(userId, { type: 'application', title: `Application ${status.toLowerCase()}`, message: `${job?.title} at ${company?.name}: status changed to ${status}.`, link: '/applications' });
  await logActivity(userId, { type: 'application', title: `Application ${status}`, subtitle: `${job?.title} – ${company?.name}`, link: '/applications' });
  return upd;
}
export async function removeApplication(userId: string, id: string) {
  const a = await repo('jobApplications').get(id);
  if (!a || a.userId !== userId) throw notFound('Application');
  if (!['Withdrawn', 'Not Selected'].includes(a.status)) throw badRequest('Withdraw the application before deleting it');
  await repo('jobApplications').remove(id);
  return true;
}

/** Workflow 8: Application → Interview scheduling → Calendar → Notification. */
export async function scheduleInterview(userId: string, appId: string, input: { title?: string; start: string; end?: string; location?: string; link?: string; notes?: string; reminderMinutes?: number }) {
  const a = await repo('jobApplications').get(appId);
  if (!a || a.userId !== userId) throw notFound('Application');
  const [job, company] = await jobAndCompany(a);
  const start = new Date(input.start);
  if (Number.isNaN(start.getTime())) throw badRequest('Invalid start time');
  const end = input.end ? new Date(input.end) : new Date(start.getTime() + 60 * 60000);
  if (end <= start) throw badRequest('End time must be after start time');
  if (a.interviewEventId) await repo('calendarEvents').remove(a.interviewEventId);
  const ev = await repo('calendarEvents').insert({
    id: newId('ev'), userId, title: input.title || `Interview – ${job?.title}`, company: company?.name || '', type: 'interview', jobId: a.jobId, applicationId: a.id, start: start.toISOString(), end: end.toISOString(),
    location: input.location || 'Online', link: input.link || '', notes: input.notes || '', reminderMinutes: input.reminderMinutes ?? 30, source: 'app', status: 'scheduled', createdAt: nowIso(),
  });
  const at = nowIso();
  const nextStep = `Interview on ${start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} at ${start.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
  const upd = await repo('jobApplications').update(a.id, { status: 'Interview Scheduled', nextStep, interviewEventId: ev.id, updatedAt: at, timeline: [...a.timeline, { status: 'Interview Scheduled', at, note: ev.title }] });
  await notify(userId, { type: 'interview', title: 'Interview scheduled', message: `${job?.title} at ${company?.name} — ${nextStep}.`, link: '/calendar' });
  await logActivity(userId, { type: 'interview', title: 'Interview scheduled', subtitle: `${job?.title} – ${company?.name}`, link: '/calendar' });
  return { application: upd, event: ev };
}
