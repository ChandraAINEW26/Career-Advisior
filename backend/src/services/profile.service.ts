import { aiService } from '../ai/index.js';
import { roleRoadmap } from '../ai/mock.js';
import { badRequest } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Obj, Rec } from '../types.js';
import { avg, newId, nowIso, round } from '../utils.js';
import { extractDocument } from '../ai/extract.js';
import { getPrefs, getProfile, matchingProfile, primaryResume, weekStart, weeklyUsage } from './context.js';
import { scoreJob } from './job.service.js';
import { logActivity, notify } from './notification.service.js';

export async function profileCompletion(userId: string, profile?: Rec) {
  const p = profile || (await getProfile(userId));
  const resume = await primaryResume(userId);
  const prefs = await repo('careerPreferences').findOne((x) => x.userId === userId);
  const parts: [boolean, number][] = [
    [!!(p.fullName && p.phone && p.location && p.about && p.headline), 15], [(p.skills || []).length >= 5, 15], [(p.education || []).length > 0, 10], [(p.projects || []).length > 0, 10],
    [(p.internships || []).length > 0, 10], [(p.certifications || []).length > 0, 5], [!!(p.linkedin || p.github), 5], [!!resume, 10], [!!(prefs && prefs.roles?.length), 5], [!!p.careerAssessmentDone, 15],
  ];
  return parts.reduce((s, [ok, w]) => s + (ok ? w : 0), 0);
}

export async function getFullProfile(userId: string) {
  const [profile, user] = await Promise.all([getProfile(userId), repo('users').get(userId)]);
  return { ...profile, profileCompletion: await profileCompletion(userId, profile), mentorStatus: user?.mentorStatus || 'none', role: user?.role };
}
export async function updateProfile(userId: string, patch: Rec) {
  const p = await getProfile(userId);
  const allowed = ['fullName', 'headline', 'degree', 'branch', 'college', 'graduationYear', 'cgpa', 'age', 'location', 'phone', 'linkedin', 'github', 'portfolio', 'about', 'experienceLevel', 'targetRole', 'skills', 'education', 'projects', 'internships', 'certifications', 'languages'];
  const clean: Rec = { id: p.id };
  for (const k of allowed) if (patch[k] !== undefined) clean[k] = patch[k];
  const merged: Rec = { ...p, ...clean, updatedAt: nowIso() };
  merged.profileCompletion = await profileCompletion(userId, merged);
  const saved = await repo('studentProfiles').update(p.id, merged);
  if (patch.fullName) await repo('users').update(userId, { name: patch.fullName });
  return saved!;
}
/** Reads a LinkedIn profile PDF, Naukri resume or any other resume into profile fields. Nothing is saved until the student confirms. */
export async function readProfileFile(f: { buffer: Buffer; ext: string }) {
  const doc = await extractDocument(f.buffer, f.ext);
  if (doc.text.replace(/\s/g, '').length < 10) throw badRequest('No text could be read from this file. Upload the original PDF or DOCX rather than a scan or photo.');
  const { data: d, meta } = await aiService.readResume(doc.text, doc.linkedin);
  const year = (s: string) => Number(String(s).match(/(?:19|20)\d{2}/)?.[0]) || '';
  return {
    source: doc.linkedin ? 'LinkedIn' : 'resume', meta, sections: d,
    profile: {
      basics: Object.fromEntries(Object.entries({ headline: d.personal.headline, phone: d.personal.phone, location: d.personal.location, linkedin: d.personal.linkedin, github: d.personal.github, portfolio: d.personal.portfolio, about: d.summary.slice(0, 1000) }).filter(([, v]) => v)),
      skills: d.skills.slice(0, 40).map((name) => ({ name: name.slice(0, 60), level: 3 })),
      education: d.education.map((e: any) => ({ id: e.id, degree: e.degree, institution: e.institution, startYear: year(e.start), endYear: year(e.end), grade: e.grade })),
      internships: d.experience.map((e: any) => ({ id: e.id, role: e.title, company: e.company, startDate: e.start, endDate: e.current ? 'Present' : e.end, description: e.bullets.join(' ').slice(0, 1000) })),
      projects: d.projects, certifications: d.certifications.map((c: any) => ({ ...c, year: year(c.year) })), languages: d.languages,
    },
  };
}
export async function updateJobResult(userId: string, r: { company: string; role: string; outcome: string }) {
  const p = await getProfile(userId);
  await repo('studentProfiles').update(p.id, { jobResult: { ...r, updatedAt: nowIso() } });
  await logActivity(userId, { type: 'profile', title: 'Job result updated', subtitle: `${r.role} at ${r.company}`, link: '/community' });
  return { ok: true, jobResult: r };
}

export async function updatePrefs(userId: string, patch: Obj) {
  const cur = await getPrefs(userId);
  const next = { ...cur, ...patch, autoApply: { ...cur.autoApply, ...(patch.autoApply || {}) }, updatedAt: nowIso() };
  return repo('careerPreferences').update(cur.id, next);
}
export async function getSettings(userId: string) {
  const s = await repo('settings').findOne((x) => x.userId === userId);
  if (s) return s;
  return repo('settings').insert({ id: newId('st'), userId, theme: 'light', language: 'English', timezone: 'Asia/Kolkata', notifications: { email: true, push: true, interviewReminders: true, jobAlerts: true, mentorRequests: true, communityActivity: true, weeklyDigest: true }, privacy: { profileVisibility: 'mentors', showInCommunity: true }, calendarSync: { outlook: { connected: false, lastSync: null, account: '' }, gmail: { connected: false, lastSync: null, account: '' } }, ai: { mode: 'auto' } });
}
export async function updateSettings(userId: string, patch: Obj) {
  const s = await getSettings(userId);
  const merged = { ...s, ...patch, notifications: { ...s.notifications, ...(patch.notifications || {}) }, privacy: { ...s.privacy, ...(patch.privacy || {}) }, id: s.id, userId };
  return repo('settings').update(s.id, merged);
}

/** Career assessment: derives suggested roles from interests + current skills and marks the profile step complete. */
export async function submitCareerAssessment(userId: string, a: { interests: string[]; workStyle: string; goal: string; strengths?: string[] }) {
  const p = await getProfile(userId);
  const maps = await repo('careerRoadmaps').all();
  const have = new Set([...p.skills.map((s: any) => s.name.toLowerCase()), ...(a.strengths || []).map((s) => s.toLowerCase())]);
  const interestMap: Record<string, string[]> = { Building: ['Software Engineer', 'Full Stack Developer', 'Backend Developer', 'Frontend Developer'], Data: ['Data Analyst', 'Data Scientist'], Design: ['UI/UX Designer', 'Product Designer (UX)'], Product: ['Product Manager'], Infrastructure: ['DevOps Engineer', 'Cloud Engineer'], Quality: ['QA Engineer'] };
  const ranked = maps.map((m) => {
    const overlap = m.requiredSkills.filter((s: any) => have.has(s.name.toLowerCase())).length / m.requiredSkills.length;
    const interest = a.interests.some((i) => (interestMap[i] || []).includes(m.role)) ? 0.4 : 0;
    return { role: m.role, fit: Math.round(Math.min(1, overlap * 0.8 + interest + 0.05) * 100), avgSalary: m.avgSalary };
  }).sort((x, y) => y.fit - x.fit).slice(0, 3);
  const result = { ...a, suggestedRoles: ranked, completedAt: nowIso() };
  await repo('studentProfiles').update(p.id, { careerAssessmentDone: true, careerAssessment: result });
  await logActivity(userId, { type: 'profile', title: 'Career assessment completed', subtitle: `Top match: ${ranked[0].role} (${ranked[0].fit}%)`, link: '/dashboard' });
  await notify(userId, { type: 'system', title: 'Career assessment complete', message: `Your top suggested role is ${ranked[0].role} (${ranked[0].fit}% fit).`, link: '/dashboard' });
  return result;
}

// ---------- Dashboard ----------
export async function dashboard(userId: string) {
  const [profile, prefs, resume, usage, apps, events, reports, codeReports, activities, jobs, companies, mentorReqs, saved] = await Promise.all([
    getProfile(userId), getPrefs(userId), primaryResume(userId), weeklyUsage(userId),
    repo('jobApplications').find((a) => a.userId === userId), repo('calendarEvents').find((e) => e.userId === userId && e.status !== 'cancelled'),
    repo('interviewReports').find((r) => r.userId === userId), repo('codingReports').find((r) => r.userId === userId),
    repo('recentActivities').find((a) => a.userId === userId), repo('jobs').all(), repo('companies').all(),
    repo('mentorRequests').find((m) => m.recipientUserId === userId && m.status === 'pending'), repo('savedJobs').find((s) => s.userId === userId),
  ]);
  const cmap = new Map(companies.map((c) => [c.id, c]));
  const appMap = new Map(apps.map((a) => [a.jobId, a]));
  const ats = resume ? (await aiService.analyzeResume(resume.sections, resume.targetRole || profile.targetRole)).data : null;
  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.start).getTime() >= now && e.type === 'interview').sort((a, b) => a.start.localeCompare(b.start));
  const match = await matchingProfile(userId);
  const scored: Rec[] = jobs.filter((j) => j.status === 'open').map((j): Rec => ({ ...j, company: cmap.get(j.companyId), matchScore: scoreJob(match, prefs, j), application: appMap.get(j.id) ? { status: appMap.get(j.id)!.status } : null }));
  const recommended = scored.sort((a, b) => b.matchScore - a.matchScore);
  const highUnapplied = recommended.filter((j) => j.matchScore >= 85 && !j.application);
  const completion = await profileCompletion(userId, profile);
  const checklist = [
    { key: 'profile', label: 'Profile & Education', done: completion >= 70 },
    { key: 'skills', label: 'Skills & Projects', done: profile.skills.length >= 6 && profile.projects.length > 0 },
    { key: 'resume', label: 'Resume Ready', done: (ats?.score || 0) >= 70 },
    { key: 'prefs', label: 'Job Preferences', done: (prefs.roles || []).length > 0 },
    { key: 'assessment', label: 'Career Assessment', done: !!profile.careerAssessmentDone },
  ];
  const readiness = Math.round(0.2 * completion + 0.2 * Math.min(100, profile.skills.length * 8) + 0.2 * (ats?.score || 0) + 0.2 * ((prefs.roles || []).length ? 100 : 0) + 0.2 * (profile.careerAssessmentDone ? 100 : 0));
  const allReports = [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lastMock = allReports[0];
  const nextActions: { title: string; description: string; cta: string; link: string; priority: number }[] = [];
  if (!lastMock || Date.now() - new Date(lastMock.createdAt).getTime() > 7 * 86400000) nextActions.push({ title: 'Complete your interview preparation', description: 'Practice key questions, get AI feedback and be interview ready.', cta: 'Start Practice', link: '/mock-interview', priority: 1 });
  if (highUnapplied.length) nextActions.push({ title: `Review ${highUnapplied.length} high-match jobs`, description: 'Personalize and improve your match score.', cta: 'Review Jobs', link: '/jobs', priority: 2 });
  if ((ats?.score || 0) < 85) nextActions.push({ title: 'Boost your ATS resume score', description: `Your resume scores ${ats?.score ?? 0}/100. Add suggested keywords to reach 85+.`, cta: 'Tailor Resume', link: '/resume-builder?tab=tailor', priority: 3 });
  if (mentorReqs.length) nextActions.push({ title: `${mentorReqs.length} mentorship requests waiting`, description: 'Respond to peers who asked for your guidance.', cta: 'View Requests', link: '/community', priority: 4 });
  if (!profile.careerAssessmentDone) nextActions.push({ title: 'Take the career assessment', description: 'Discover roles that fit your interests and skills.', cta: 'Start Assessment', link: '/dashboard?assessment=1', priority: 5 });
  nextActions.sort((a, b) => a.priority - b.priority);
  const ws = weekStart();
  const trend = Array.from({ length: 6 }, (_, i) => {
    const from = new Date(ws); from.setDate(from.getDate() - (5 - i) * 7);
    const to = new Date(from); to.setDate(to.getDate() + 7);
    return { week: from.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), applications: apps.filter((a) => { const t = new Date(a.appliedAt); return t >= from && t < to; }).length };
  });
  const scores = [...allReports.map((r) => ({ at: r.createdAt, score: r.overallScore, kind: 'Interview' })), ...codeReports.map((r) => ({ at: r.createdAt, score: r.score, kind: 'Code Test' }))].sort((a, b) => a.at.localeCompare(b.at)).slice(-8).map((s) => ({ date: new Date(s.at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), score: s.score, kind: s.kind }));
  return {
    user: { name: profile.fullName, firstName: profile.fullName.split(' ')[0], headline: profile.headline },
    stats: {
      profileCompletion: completion, resumeScore: ats?.score ?? 0, weekly: usage, totalApplications: apps.length, autoApplied: apps.filter((a) => a.appliedVia === 'auto').length,
      interviews: { upcoming: upcoming.length, next: upcoming[0] || null, scheduledApplications: apps.filter((a) => a.status === 'Interview Scheduled').length }, savedJobs: saved.length,
    },
    recommendedJobs: recommended.slice(0, 5).map((j) => ({ id: j.id, title: j.title, company: j.company, location: j.location, workMode: j.workMode, salary: j.salary, matchScore: j.matchScore, application: j.application })),
    resume: resume ? { id: resume.id, title: resume.title, fileName: resume.fileName, updatedAt: resume.updatedAt, atsScore: ats?.score, grade: ats?.grade } : null,
    career: { readiness, checklist, metrics: profile.careerReadiness },
    recentActivities: activities.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6),
    nextActions,
    charts: { applicationTrend: trend, scoreTrend: scores, byStatus: ['Applied', 'In Review', 'Assessment Sent', 'Interview Scheduled', 'Selected', 'Not Selected', 'Withdrawn'].map((s) => ({ status: s, count: apps.filter((a) => a.status === s).length })).filter((x) => x.count > 0) },
    performance: { avgInterview: round(avg(allReports.map((r) => r.overallScore))), avgCode: round(avg(codeReports.map((r) => r.score))) },
  };
}

export async function skillGapFor(userId: string, role?: string) {
  const profile = await getProfile(userId);
  const resume = await primaryResume(userId);
  const names = [...profile.skills.map((s: any) => s.name), ...(resume?.sections?.skills || [])];
  const r = await aiService.skillGap(names, role || profile.targetRole);
  return r.data;
}
export async function roadmapFor(role: string) {
  if (!role) throw badRequest('role required');
  return roleRoadmap(role);
}
