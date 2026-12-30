import { Router } from 'express';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import { aiService } from '../ai/index.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { h, validate } from '../middleware/validate.js';
import { authLimiter, liveJobsLimiter } from '../middleware/security.js';
import { checkUpload, storeUpload, upload } from '../middleware/upload.js';
import { readFile, repo, storageKind } from '../repositories/index.js';
import { config } from '../config.js';
import * as V from '../validators/schemas.js';
import * as auth from '../services/auth.service.js';
import * as jobSvc from '../services/job.service.js';
import * as liveSvc from '../services/live-jobs.service.js';
import * as profileSvc from '../services/profile.service.js';
import * as resumeSvc from '../services/resume.service.js';
import * as coachSvc from '../services/coach.service.js';
import * as interviewSvc from '../services/interview.service.js';
import * as codingSvc from '../services/coding.service.js';
import * as prepSvc from '../services/prep.service.js';
import * as comSvc from '../services/community.service.js';
import * as calSvc from '../services/calendar.service.js';
import * as notifSvc from '../services/notification.service.js';
import { globalSearch } from '../services/search.service.js';
import * as adminSvc from '../services/admin.service.js';

const uid = (req: any) => req.user!.id as string;
const ok = (res: any, data: unknown, status = 200) => res.status(status).json(data);

export function buildRouter() {
  const r = Router();

  // ---------- Public ----------
  r.get('/health', (_req, res) => ok(res, { status: 'ok', time: new Date().toISOString(), storage: storageKind, ai: aiService.status().effectiveMode }));
  const a = Router();
  a.use(authLimiter);
  a.post('/login', validate(V.auth.login), h(async (req, res) => ok(res, await auth.login(req.body.email, req.body.password, !!req.body.remember, req.headers['user-agent']))));
  a.post('/register', validate(V.auth.register), h(async (req, res) => ok(res, await auth.register(req.body, req.headers['user-agent']), 201)));
  a.post('/forgot-password', validate(V.auth.forgot), h(async (req, res) => ok(res, await auth.forgotPassword(req.body.email))));
  a.post('/reset-password', validate(V.auth.reset), h(async (req, res) => { await auth.resetPassword(req.body.token, req.body.password); ok(res, { message: 'Password updated. Please sign in.' }); }));
  r.use('/auth', a);
  // Real adverts from Adzuna. Must stay public: showing them behind a login needs a commercial licence.
  r.get('/live-jobs', liveJobsLimiter, validate(V.jobs.live, 'query'), h(async (req, res) => ok(res, await liveSvc.searchLiveJobs(req.query as any))));
  // Resource files are fetched via links/new tabs, so they accept ?access_token=
  r.get('/prep/resources/file/:name', authenticate, h(async (req, res) => {
    const name = path.basename(String(req.params.name));
    const content = await readFile(name);
    if (!content) throw notFound('File');
    res.type(path.extname(name)).send(content);
  }));

  // ---------- Authenticated ----------
  r.use(authenticate);
  r.get('/auth/me', h(async (req, res) => ok(res, await auth.me(uid(req)))));
  r.post('/auth/logout', h(async (req, res) => { await auth.logout(req.user!.sessionId); ok(res, { ok: true }); }));
  r.get('/auth/sessions', h(async (req, res) => ok(res, await auth.listSessions(uid(req), req.user!.sessionId))));
  r.delete('/auth/sessions/:id', h(async (req, res) => { await auth.revokeSession(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  r.post('/auth/change-password', validate(V.auth.change), h(async (req, res) => { await auth.changePassword(uid(req), req.body.currentPassword, req.body.newPassword); ok(res, { ok: true }); }));

  // RBAC: institution portals
  r.get('/admin/overview', requireRole('college_admin', 'placement_officer'), h(async (_req, res) => ok(res, await adminSvc.overview())));
  r.get('/admin/students', requireRole('college_admin', 'placement_officer', 'recruiter'), h(async (_req, res) => ok(res, await adminSvc.students())));

  // Everything below is the student experience.
  const s = Router();
  s.use(requireRole('student', 'college_admin', 'placement_officer'));

  s.get('/ai/status', (_req, res) => ok(res, aiService.status()));
  s.get('/dashboard', h(async (req, res) => ok(res, await profileSvc.dashboard(uid(req)))));
  s.get('/search', h(async (req, res) => ok(res, await globalSearch(uid(req), String(req.query.q || '')))));
  s.get('/meta/skills', h(async (_req, res) => ok(res, (await repo('skills').all()).map((x) => ({ name: x.name, category: x.category })))));
  s.get('/meta/companies', h(async (_req, res) => ok(res, await repo('companies').all())));

  // Profile / preferences / settings
  s.get('/profile', h(async (req, res) => ok(res, await profileSvc.getFullProfile(uid(req)))));
  s.post('/profile/import', upload.single('file'), h(async (req, res) => { const f = checkUpload(req.file, ['.pdf', '.docx', '.txt']); ok(res, await profileSvc.readProfileFile(f)); }));
  s.put('/profile', validate(V.profile.update), h(async (req, res) => ok(res, await profileSvc.updateProfile(uid(req), req.body))));
  s.post('/profile/job-result', validate(V.profile.jobResult), h(async (req, res) => ok(res, await profileSvc.updateJobResult(uid(req), req.body))));
  s.post('/profile/career-assessment', validate(V.profile.assessment), h(async (req, res) => ok(res, await profileSvc.submitCareerAssessment(uid(req), req.body))));
  s.get('/profile/skill-gap', h(async (req, res) => ok(res, await profileSvc.skillGapFor(uid(req), req.query.role as string | undefined))));
  s.get('/preferences', h(async (req, res) => ok(res, await (await import('../services/context.js')).getPrefs(uid(req)))));
  s.put('/preferences', validate(V.profile.prefs), h(async (req, res) => ok(res, await profileSvc.updatePrefs(uid(req), req.body))));
  s.get('/settings', h(async (req, res) => ok(res, await profileSvc.getSettings(uid(req)))));
  s.put('/settings', validate(V.profile.settings), h(async (req, res) => ok(res, await profileSvc.updateSettings(uid(req), req.body))));

  // Jobs & applications
  s.get('/jobs', validate(V.jobs.query, 'query'), h(async (req, res) => ok(res, await jobSvc.listJobs(uid(req), req.query as any))));
  s.get('/jobs/saved', h(async (req, res) => ok(res, await jobSvc.listJobs(uid(req), { ...(req.query as any), tab: 'saved', pageSize: 50 }))));
  s.get('/live-jobs/me', h(async (req, res) => ok(res, await liveSvc.liveJobContext(uid(req)))));
  s.post('/live-jobs/track', validate(V.jobs.track), h(async (req, res) => ok(res, await liveSvc.trackLiveJob(uid(req), req.body), 201)));
  s.get('/jobs/:id', h(async (req, res) => ok(res, await jobSvc.getJob(uid(req), String(req.params.id)))));
  s.post('/jobs/:id/save', h(async (req, res) => ok(res, await jobSvc.toggleSave(uid(req), String(req.params.id), true))));
  s.delete('/jobs/:id/save', h(async (req, res) => ok(res, await jobSvc.toggleSave(uid(req), String(req.params.id), false))));
  s.post('/applications', validate(V.jobs.apply), h(async (req, res) => ok(res, await jobSvc.applyToJob(uid(req), req.body), 201)));
  s.post('/applications/auto-apply', validate(V.jobs.auto), h(async (req, res) => ok(res, await jobSvc.autoApply(uid(req), req.body.jobIds))));
  s.get('/applications', validate(V.jobs.appQuery, 'query'), h(async (req, res) => ok(res, await jobSvc.listApplications(uid(req), req.query as any))));
  s.get('/applications/:id', h(async (req, res) => ok(res, await jobSvc.getApplication(uid(req), String(req.params.id)))));
  s.patch('/applications/:id/status', validate(V.jobs.status), h(async (req, res) => ok(res, await jobSvc.updateApplicationStatus(uid(req), String(req.params.id), req.body.status, req.body.note))));
  s.post('/applications/:id/withdraw', h(async (req, res) => ok(res, await jobSvc.updateApplicationStatus(uid(req), String(req.params.id), 'Withdrawn', 'Withdrawn by candidate'))));
  s.post('/applications/:id/schedule-interview', validate(V.jobs.schedule), h(async (req, res) => ok(res, await jobSvc.scheduleInterview(uid(req), String(req.params.id), req.body), 201)));
  s.delete('/applications/:id', h(async (req, res) => { await jobSvc.removeApplication(uid(req), String(req.params.id)); ok(res, { ok: true }); }));

  // Resumes
  s.get('/resumes', h(async (req, res) => ok(res, await resumeSvc.listResumes(uid(req)))));
  s.post('/resumes', validate(V.resumes.create), h(async (req, res) => ok(res, await resumeSvc.createResume(uid(req), req.body), 201)));
  s.post('/resumes/upload', upload.single('file'), h(async (req, res) => { const f = await storeUpload(req.file, ['.pdf', '.docx', '.doc', '.txt']); ok(res, await resumeSvc.createFromUpload(uid(req), f), 201); }));
  s.post('/resumes/extract-skills', validate(V.resumes.jd), h(async (req, res) => ok(res, await resumeSvc.aiExtractSkills(uid(req), req.body))));
  s.get('/cover-letters', h(async (req, res) => ok(res, await resumeSvc.listCoverLetters(uid(req)))));
  s.post('/cover-letters', validate(V.resumes.coverSave), h(async (req, res) => ok(res, await resumeSvc.saveCoverLetter(uid(req), req.body), 201)));
  s.delete('/cover-letters/:id', h(async (req, res) => { await resumeSvc.deleteCoverLetter(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.get('/resumes/:id', h(async (req, res) => ok(res, await resumeSvc.getResume(uid(req), String(req.params.id)))));
  s.put('/resumes/:id', validate(V.resumes.update), h(async (req, res) => ok(res, await resumeSvc.updateResume(uid(req), String(req.params.id), req.body))));
  s.delete('/resumes/:id', h(async (req, res) => { await resumeSvc.deleteResume(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.post('/resumes/:id/duplicate', h(async (req, res) => ok(res, await resumeSvc.duplicateResume(uid(req), String(req.params.id)), 201)));
  s.post('/resumes/:id/primary', h(async (req, res) => ok(res, await resumeSvc.setPrimary(uid(req), String(req.params.id)))));
  s.post('/resumes/:id/analyze', validate(V.resumes.jd), h(async (req, res) => ok(res, await resumeSvc.analyze(uid(req), String(req.params.id), req.body))));
  s.post('/resumes/:id/compare', validate(V.resumes.jd), h(async (req, res) => ok(res, await resumeSvc.compare(uid(req), String(req.params.id), req.body))));
  s.post('/resumes/:id/tailor', validate(V.resumes.tailor), h(async (req, res) => ok(res, await resumeSvc.tailor(uid(req), String(req.params.id), req.body), 201)));
  s.post('/resumes/:id/ai/review', h(async (req, res) => ok(res, await resumeSvc.aiReview(uid(req), String(req.params.id)))));
  s.post('/resumes/:id/ai/summary', validate(V.resumes.summary), h(async (req, res) => ok(res, await resumeSvc.aiSummary(uid(req), String(req.params.id), req.body.role))));
  s.post('/resumes/:id/ai/bullets', validate(V.resumes.bullets), h(async (req, res) => ok(res, await resumeSvc.aiBullets(uid(req), String(req.params.id), req.body.bullets))));
  s.post('/resumes/:id/ai/skills', validate(V.resumes.jd), h(async (req, res) => ok(res, await resumeSvc.aiExtractSkills(uid(req), req.body, String(req.params.id)))));
  s.post('/resumes/:id/ai/cover-letter', validate(V.resumes.cover), h(async (req, res) => ok(res, await resumeSvc.aiCoverLetter(uid(req), String(req.params.id), req.body))));
  s.get('/resumes/:id/export', h(async (req, res) => {
    const resume = await resumeSvc.getResume(uid(req), String(req.params.id));
    const fmt = String(req.query.format || 'txt');
    if (fmt === 'json') { res.setHeader('Content-Disposition', `attachment; filename="${resume.title}.json"`); return ok(res, resume.sections); }
    if (fmt !== 'txt') throw badRequest('Supported formats: txt, json (PDF export is rendered in the browser via Print → Save as PDF)');
    res.type('text/plain').setHeader('Content-Disposition', `attachment; filename="${resume.title}.txt"`);
    res.send(resumeSvc.exportText(resume));
  }));

  // AI Career Coach
  s.get('/coach/prompts', (_req, res) => ok(res, coachSvc.SUGGESTED_PROMPTS));
  s.get('/coach/sessions', h(async (req, res) => ok(res, await coachSvc.listSessions(uid(req), req.query.q as string | undefined))));
  s.post('/coach/sessions', validate(V.coach.create), h(async (req, res) => ok(res, await coachSvc.createSession(uid(req), req.body.title), 201)));
  s.patch('/coach/sessions/:id', validate(V.coach.patch), h(async (req, res) => ok(res, await coachSvc.renameSession(uid(req), String(req.params.id), req.body))));
  s.delete('/coach/sessions/:id', h(async (req, res) => { await coachSvc.deleteSession(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.get('/coach/sessions/:id/messages', h(async (req, res) => ok(res, await coachSvc.listMessages(uid(req), String(req.params.id)))));
  s.post('/coach/attachments', upload.single('file'), h(async (req, res) => { const f = await storeUpload(req.file); ok(res, await coachSvc.addAttachment(uid(req), f), 201); }));
  s.post('/coach/messages', validate(V.coach.send), h(async (req, res) => ok(res, await coachSvc.sendMessage(uid(req), req.body.sessionId, req.body.content, req.body.attachmentIds), 201)));

  // Mock interview
  s.get('/interviews/options', h(async (req, res) => ok(res, await interviewSvc.options(uid(req)))));
  s.post('/interviews/sessions', validate(V.interview.create), h(async (req, res) => ok(res, await interviewSvc.createSession(uid(req), req.body), 201)));
  s.get('/interviews/sessions', h(async (req, res) => ok(res, await interviewSvc.listSessions(uid(req)))));
  s.get('/interviews/sessions/:id', h(async (req, res) => ok(res, await interviewSvc.getSession(uid(req), String(req.params.id)))));
  s.post('/interviews/sessions/:id/answers', validate(V.interview.answer), h(async (req, res) => ok(res, await interviewSvc.saveAnswer(uid(req), String(req.params.id), req.body))));
  s.patch('/interviews/sessions/:id/progress', validate(V.interview.progress), h(async (req, res) => ok(res, await interviewSvc.updateProgress(uid(req), String(req.params.id), req.body))));
  s.post('/interviews/sessions/:id/complete', validate(V.interview.complete), h(async (req, res) => ok(res, await interviewSvc.complete(uid(req), String(req.params.id), req.body.elapsedSec))));
  s.get('/interviews/reports', h(async (req, res) => ok(res, await interviewSvc.listReports(uid(req)))));
  s.get('/interviews/reports/:id', h(async (req, res) => ok(res, await interviewSvc.getReport(uid(req), String(req.params.id)))));
  s.delete('/interviews/reports/:id', h(async (req, res) => { await interviewSvc.deleteReport(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.post('/interviews/reports/:id/retake', h(async (req, res) => ok(res, await interviewSvc.retake(uid(req), String(req.params.id)), 201)));
  s.get('/reports', validate(V.interview.reports, 'query'), h(async (req, res) => ok(res, await interviewSvc.allReports(uid(req), req.query as any))));

  // Coding assessments
  s.get('/coding/languages', (_req, res) => ok(res, codingSvc.LANGUAGES));
  s.get('/coding/problems', validate(V.coding.problems, 'query'), h(async (req, res) => ok(res, await codingSvc.listProblems(req.query as any))));
  s.get('/coding/problems/:id', h(async (req, res) => ok(res, await codingSvc.getProblem(String(req.params.id)))));
  s.post('/coding/sessions', validate(V.coding.start), h(async (req, res) => ok(res, await codingSvc.startTest(uid(req), req.body), 201)));
  s.get('/coding/sessions/:id', h(async (req, res) => ok(res, await codingSvc.getSession(uid(req), String(req.params.id)))));
  s.post('/coding/run', validate(V.coding.run), h(async (req, res) => ok(res, await codingSvc.simulateRun(req.body.problemId, req.body.language, req.body.code, req.body.custom))));
  s.post('/coding/sessions/:id/submissions', validate(V.coding.submit), h(async (req, res) => ok(res, await codingSvc.submit(uid(req), String(req.params.id), req.body), 201)));
  s.post('/coding/sessions/:id/complete', h(async (req, res) => ok(res, await codingSvc.complete(uid(req), String(req.params.id)))));
  s.get('/coding/reports', h(async (req, res) => ok(res, await codingSvc.listReports(uid(req)))));
  s.get('/coding/reports/:id', h(async (req, res) => ok(res, await codingSvc.getReport(uid(req), String(req.params.id)))));
  s.post('/coding/reports/:id/retake', h(async (req, res) => ok(res, await codingSvc.retake(uid(req), String(req.params.id)), 201)));
  s.delete('/coding/reports/:id', h(async (req, res) => { await codingSvc.deleteReport(uid(req), String(req.params.id)); ok(res, { ok: true }); }));

  // Interview preparation & learning
  s.get('/prep/plan', h(async (req, res) => ok(res, await prepSvc.getPlan(uid(req)))));
  s.post('/prep/plan/generate', validate(V.prep.plan), h(async (req, res) => { await prepSvc.generatePlan(uid(req), req.body.role); ok(res, await prepSvc.getPlan(uid(req))); }));
  s.get('/prep/resources', validate(V.prep.resources, 'query'), h(async (req, res) => ok(res, await prepSvc.listResources(uid(req), req.query as any))));
  s.post('/prep/resources', upload.single('file'), h(async (req, res) => {
    const body = V.prep.add.parse(req.body);
    const f = req.file ? await storeUpload(req.file, ['.pdf', '.docx', '.doc']) : undefined;
    ok(res, await prepSvc.addResource(uid(req), body, f), 201);
  }));
  s.delete('/prep/resources/:id', h(async (req, res) => { await prepSvc.deleteResource(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.put('/prep/resources/:id/progress', validate(V.prep.progress), h(async (req, res) => ok(res, await prepSvc.setProgress(uid(req), String(req.params.id), req.body.status))));
  s.get('/learning', h(async (req, res) => ok(res, await prepSvc.learning(uid(req), req.query.role as string | undefined))));

  s.post('/learning/guide', validate(V.prep.guide), h(async (req, res) => ok(res, await prepSvc.skillGuide(uid(req), req.body.skill, req.body.role))));
  s.post('/learning/skills', validate(V.prep.skill), h(async (req, res) => ok(res, await prepSvc.addSkill(uid(req), req.body.skill, req.body.level))));

  // Community & mentors
  s.get('/community/categories', (_req, res) => ok(res, comSvc.CATEGORIES));
  s.get('/community/sidebar', h(async (req, res) => ok(res, await comSvc.sidebar(uid(req)))));
  s.get('/community/posts', validate(V.community.posts, 'query'), h(async (req, res) => ok(res, await comSvc.listPosts(uid(req), req.query as any))));
  s.post('/community/posts', validate(V.community.post), h(async (req, res) => ok(res, await comSvc.createPost(uid(req), req.body), 201)));
  s.get('/community/posts/:id', h(async (req, res) => ok(res, await comSvc.getPost(uid(req), String(req.params.id)))));
  s.put('/community/posts/:id', validate(V.community.postPatch), h(async (req, res) => ok(res, await comSvc.updatePost(uid(req), String(req.params.id), req.body))));
  s.delete('/community/posts/:id', h(async (req, res) => { await comSvc.deletePost(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.post('/community/posts/:id/like', h(async (req, res) => ok(res, await comSvc.toggleLike(uid(req), String(req.params.id)))));
  s.post('/community/posts/:id/bookmark', h(async (req, res) => ok(res, await comSvc.toggleBookmark(uid(req), String(req.params.id)))));
  s.post('/community/posts/:id/share', h(async (req, res) => ok(res, await comSvc.sharePost(String(req.params.id)))));
  s.post('/community/posts/:id/comments', validate(V.community.comment), h(async (req, res) => ok(res, await comSvc.addComment(uid(req), String(req.params.id), req.body.content, req.body.parentId), 201)));
  s.delete('/community/comments/:id', h(async (req, res) => { await comSvc.deleteComment(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.get('/mentors', validate(V.community.mentors, 'query'), h(async (req, res) => ok(res, await comSvc.listMentors(uid(req), req.query as any))));
  s.get('/mentors/:id', h(async (req, res) => ok(res, await comSvc.getMentor(uid(req), String(req.params.id)))));
  s.post('/mentors/:id/connect', validate(V.community.connect), h(async (req, res) => ok(res, await comSvc.connect(uid(req), String(req.params.id), req.body.message), 201)));
  s.get('/mentor-requests/incoming', h(async (req, res) => ok(res, await comSvc.incomingRequests(uid(req)))));
  s.get('/mentor-requests/outgoing', h(async (req, res) => ok(res, await comSvc.outgoingRequests(uid(req)))));
  s.post('/mentor-requests/:id/respond', validate(V.community.respond), h(async (req, res) => ok(res, await comSvc.respond(uid(req), String(req.params.id), req.body.action))));
  s.delete('/mentor-requests/:id', h(async (req, res) => ok(res, await comSvc.cancelRequest(uid(req), String(req.params.id)))));
  s.post('/mentor/eligibility', validate(V.community.mentorForm), h(async (req, res) => ok(res, comSvc.checkEligibility(req.body))));
  s.post('/mentor/apply', validate(V.community.mentorForm), h(async (req, res) => ok(res, await comSvc.applyMentor(uid(req), req.body), 201)));
  s.get('/mentor/application', h(async (req, res) => ok(res, await comSvc.myMentorApplication(uid(req)))));

  // Calendar & notifications
  s.get('/calendar/events', validate(V.calendar.query, 'query'), h(async (req, res) => ok(res, await calSvc.listEvents(uid(req), req.query as any))));
  s.post('/calendar/events', validate(V.calendar.event), h(async (req, res) => ok(res, await calSvc.createEvent(uid(req), req.body), 201)));
  s.get('/calendar/events/:id', h(async (req, res) => ok(res, await calSvc.getEvent(uid(req), String(req.params.id)))));
  s.put('/calendar/events/:id', validate(V.calendar.patch), h(async (req, res) => ok(res, await calSvc.updateEvent(uid(req), String(req.params.id), req.body))));
  s.delete('/calendar/events/:id', h(async (req, res) => { await calSvc.deleteEvent(uid(req), String(req.params.id)); ok(res, { ok: true }); }));
  s.get('/calendar/sync', h(async (req, res) => ok(res, await calSvc.syncStatus(uid(req)))));
  s.post('/calendar/sync/:provider/connect', validate(V.calendar.connect), h(async (req, res) => ok(res, await calSvc.connectProvider(uid(req), String(req.params.provider), req.body.account))));
  s.post('/calendar/sync/:provider', h(async (req, res) => ok(res, await calSvc.syncProvider(uid(req), String(req.params.provider)))));
  s.delete('/calendar/sync/:provider', h(async (req, res) => ok(res, await calSvc.disconnectProvider(uid(req), String(req.params.provider)))));
  s.get('/notifications', validate(V.notifications.query, 'query'), h(async (req, res) => ok(res, await notifSvc.listNotifications(uid(req), req.query as any))));
  s.get('/notifications/unread-count', h(async (req, res) => ok(res, { count: await notifSvc.unreadCount(uid(req)) })));
  s.post('/notifications/read-all', h(async (req, res) => ok(res, { updated: await notifSvc.markAllRead(uid(req)) })));
  s.patch('/notifications/:id', h(async (req, res) => { const n = await notifSvc.markRead(uid(req), String(req.params.id), req.body?.read !== false); if (!n) throw notFound('Notification'); ok(res, n); }));
  s.delete('/notifications/:id', h(async (req, res) => { if (!(await notifSvc.removeNotification(uid(req), String(req.params.id)))) throw notFound('Notification'); ok(res, { ok: true }); }));

  r.use(s);
  void jwt; void forbidden; void config;
  return r;
}
