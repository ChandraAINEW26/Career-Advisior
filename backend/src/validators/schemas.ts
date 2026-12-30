import { z } from 'zod';

const str = (max = 200) => z.string().trim().max(max);
const req = (max = 200) => z.string().trim().min(1, 'Required').max(max);
const bool = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);
const page = { page: z.coerce.number().int().min(1).optional(), pageSize: z.coerce.number().int().min(1).max(100).optional() };
const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date/time');

export const password = z.string().min(8, 'At least 8 characters').max(100).regex(/[A-Z]/, 'Include an uppercase letter').regex(/[a-z]/, 'Include a lowercase letter').regex(/\d/, 'Include a number');
export const auth = {
  login: z.object({ email: z.string().trim().email('Enter a valid email'), password: z.string().min(1, 'Password is required').max(100), remember: bool.optional() }),
  register: z.object({ name: req(80), email: z.string().trim().email('Enter a valid email').max(120), password, degree: str(60).optional(), branch: str(80).optional(), college: str(120).optional(), targetRole: str(80).optional() }),
  forgot: z.object({ email: z.string().trim().email('Enter a valid email') }),
  reset: z.object({ token: z.string().min(10), password }),
  change: z.object({ currentPassword: z.string().min(1), newPassword: password }),
};
export const jobs = {
  query: z.object({ tab: z.enum(['foryou', 'india', 'abroad', 'saved', 'auto', 'all']).optional(), q: str().optional(), location: str().optional(), role: str().optional(), type: str().optional(), experience: str().optional(), workMode: str().optional(), skill: str().optional(), sort: z.enum(['match', 'recent', 'salary']).optional(), salaryMin: z.coerce.number().min(0).optional(), salaryMax: z.coerce.number().min(0).optional(), minMatch: z.coerce.number().min(0).max(100).optional(), ...page }),
  live: z.object({ what: str(80).optional(), where: str(60).optional(), level: z.enum(['entry', 'any']).optional(), page: z.coerce.number().int().min(1).max(10).optional() }),
  track: z.object({ id: z.string().regex(/^\w{1,40}$/), title: req(160), company: req(120), location: str(120).optional(), url: z.string().max(2000), matchScore: z.number().int().min(0).max(100).optional() }),
  apply: z.object({ jobId: req(), resumeId: str().optional(), coverLetterId: str().optional(), tailored: bool.optional() }),
  auto: z.object({ jobIds: z.array(req()).min(1, 'Select at least one job').max(50) }),
  appQuery: z.object({ q: str().optional(), status: str().optional(), company: str().optional(), location: str().optional(), sort: z.enum(['latest', 'oldest', 'match']).optional(), ...page }),
  status: z.object({ status: req(40), note: str(300).optional() }),
  schedule: z.object({ title: str(120).optional(), start: iso, end: iso.optional(), location: str(160).optional(), link: str(300).optional(), notes: str(500).optional(), reminderMinutes: z.coerce.number().int().min(0).max(1440).optional() }),
};
const skill = z.object({ name: req(60), level: z.coerce.number().int().min(1).max(5) });
export const profile = {
  update: z.object({ fullName: req(80).optional(), headline: str(160).optional(), degree: str(60).optional(), branch: str(80).optional(), college: str(120).optional(), graduationYear: z.coerce.number().int().min(2000).max(2040).optional(), cgpa: z.coerce.number().min(0).max(10).optional(), age: z.coerce.number().int().min(14).max(70).optional(), location: str(120).optional(), phone: str(30).optional(), linkedin: str(200).optional(), github: str(200).optional(), portfolio: str(200).optional(), about: str(1000).optional(), experienceLevel: str(60).optional(), targetRole: str(80).optional(), skills: z.array(skill).max(60).optional(), education: z.array(z.any()).max(10).optional(), projects: z.array(z.any()).max(20).optional(), internships: z.array(z.any()).max(20).optional(), certifications: z.array(z.any()).max(20).optional(), languages: z.array(z.any()).max(10).optional() }),
  prefs: z.object({ locations: z.array(str(60)).max(20).optional(), roles: z.array(str(80)).max(10).optional(), salaryMin: z.coerce.number().min(0).optional(), salaryMax: z.coerce.number().min(0).optional(), jobTypes: z.array(str(30)).optional(), workModes: z.array(str(30)).optional(), experienceLevel: str(40).optional(), industries: z.array(str(60)).optional(), openToAbroad: bool.optional(), autoApply: z.object({ enabled: bool.optional(), weeklyLimit: z.coerce.number().int().min(1).max(100).optional(), minMatchScore: z.coerce.number().int().min(50).max(100).optional() }).optional() }),
  settings: z.object({ theme: z.enum(['light', 'dark']).optional(), language: str(30).optional(), timezone: str(60).optional(), notifications: z.record(z.string(), bool).optional(), privacy: z.object({ profileVisibility: z.enum(['public', 'mentors', 'private']).optional(), showInCommunity: bool.optional() }).optional(), ai: z.object({ mode: z.enum(['auto', 'mock']).optional() }).optional() }),
  jobResult: z.object({ company: req(120), role: req(120), outcome: z.enum(['Placed', 'Multiple Offers', 'Internship']) }),
  assessment: z.object({ interests: z.array(str(40)).min(1, 'Pick at least one interest'), workStyle: req(40), goal: req(60), strengths: z.array(str(40)).optional() }),
};
export const resumes = {
  create: z.object({ title: str(80).optional(), targetRole: str(80).optional(), fromProfile: bool.optional(), sections: z.any().optional() }),
  update: z.object({ title: req(80).optional(), targetRole: str(80).optional(), template: str(30).optional(), sectionOrder: z.array(str(60)).optional(), sections: z.object({ personal: z.record(z.string(), z.any()), summary: z.string().max(2000), experience: z.array(z.any()).max(20), education: z.array(z.any()).max(10), skills: z.array(z.string().max(60)).max(80), projects: z.array(z.any()).max(20), internships: z.array(z.any()).max(20), certifications: z.array(z.any()).max(20), languages: z.array(z.any()).max(10), links: z.array(z.any()).max(10) }).optional() }),
  jd: z.object({ jobId: str().optional(), jdText: z.string().max(12000).optional() }),
  tailor: z.object({ jobId: str().optional(), jdText: z.string().max(12000).optional(), keywords: z.array(str(60)).optional(), regenerateSummary: bool.optional(), title: str(80).optional() }),
  summary: z.object({ role: str(80).optional() }),
  bullets: z.object({ bullets: z.array(z.string().min(3).max(1000)).max(12).optional() }),
  cover: z.object({ jobId: str().optional(), jdText: z.string().max(12000).optional(), save: bool.optional() }),
  coverSave: z.object({ id: str().optional(), title: str(120).optional(), content: z.string().max(6000).optional(), resumeId: str().optional(), jobId: str().optional() }),
};
export const coach = {
  create: z.object({ title: str(80).optional() }),
  patch: z.object({ title: req(80).optional(), pinned: bool.optional() }),
  send: z.object({ sessionId: str().optional(), content: z.string().trim().min(1, 'Message cannot be empty').max(4000), attachmentIds: z.array(str()).max(5).optional() }),
};
export const interview = {
  create: z.object({ type: z.enum(['general', 'technical', 'role']), role: req(80), experience: req(60), mode: z.enum(['voice', 'video', 'text']), questionCount: z.coerce.number().int().min(3).max(15).optional() }),
  answer: z.object({ questionId: req(), transcript: z.string().max(6000), durationSec: z.coerce.number().min(0).max(3600), skipped: bool.optional(), currentIndex: z.coerce.number().int().min(0).optional(), elapsedSec: z.coerce.number().min(0).optional() }),
  progress: z.object({ status: z.enum(['in_progress', 'paused']).optional(), currentIndex: z.coerce.number().int().min(0).optional(), elapsedSec: z.coerce.number().min(0).optional() }),
  complete: z.object({ elapsedSec: z.coerce.number().min(0).max(36000).optional() }),
  reports: z.object({ q: str().optional(), kind: str().optional(), role: str().optional(), experience: str().optional(), sort: z.enum(['latest', 'oldest', 'score']).optional(), ...page }),
};
export const coding = {
  problems: z.object({ q: str().optional(), difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(), topic: str().optional(), role: str().optional(), ...page }),
  start: z.object({ role: req(80), experience: req(60), count: z.coerce.number().int().min(1).max(5).optional() }),
  run: z.object({ problemId: req(), language: z.enum(['javascript', 'python', 'java', 'cpp']), code: z.string().max(30000), custom: z.array(z.object({ input: z.array(z.any()), expected: z.any() })).max(10).optional() }),
  submit: z.object({ problemId: req(), language: z.enum(['javascript', 'python', 'java', 'cpp']), code: z.string().min(1, 'Code is empty').max(30000), executionMode: z.enum(['browser-sandbox', 'simulated']), runtimeMs: z.coerce.number().min(0).optional(), results: z.array(z.object({ testId: z.string(), passed: z.boolean(), actual: z.any().optional(), error: z.string().optional() })).max(60).optional() }),
};
export const prep = {
  resources: z.object({ q: str().optional(), topic: str().optional(), technology: str().optional(), level: str().optional(), contributor: str().optional(), type: str().optional(), sort: z.enum(['latest', 'oldest', 'title']).optional(), recommendedOnly: bool.optional(), ...page }),
  add: z.object({ title: req(140), topicArea: req(60), technology: req(60), level: z.enum(['Beginner', 'Mid-level', 'Expert', 'All Levels']), type: z.enum(['YouTube', 'PDF', 'Website', 'Word (DOCX)']).default('Website'), url: z.string().trim().url('Enter a valid URL').max(400).optional(), description: str(400).optional() }),
  plan: z.object({ role: str(80).optional() }),
  guide: z.object({ skill: req(60), role: str(80).optional() }),
  skill: z.object({ skill: req(60), level: z.coerce.number().int().min(1).max(5).default(3) }),
  progress: z.object({ status: z.enum(['none', 'in_progress', 'completed']) }),
};
export const community = {
  posts: z.object({ category: str().optional(), q: str().optional(), tag: str().optional(), mine: bool.optional(), bookmarked: bool.optional(), sort: z.enum(['latest', 'popular']).optional(), ...page }),
  post: z.object({ title: req(160), body: z.string().trim().min(20, 'Write at least 20 characters').max(5000), category: req(40), tags: z.array(str(30)).max(6).optional() }),
  postPatch: z.object({ title: req(160).optional(), body: z.string().trim().min(20).max(5000).optional(), category: str(40).optional(), tags: z.array(str(30)).max(6).optional() }),
  comment: z.object({ content: z.string().trim().min(1, 'Comment cannot be empty').max(1000), parentId: str().optional() }),
  mentors: z.object({ q: str().optional(), technology: str().optional(), experience: str().optional(), availability: str().optional(), industry: str().optional(), sort: z.enum(['relevance', 'rating', 'mentees']).optional(), ...page }),
  connect: z.object({ message: z.string().trim().min(10, 'Add a short message (10+ characters)').max(500) }),
  respond: z.object({ action: z.enum(['accept', 'decline']) }),
  mentorForm: z.object({ currentRole: req(80), company: req(80), yearsExperience: req(10), domain: req(60), crackedInterview: bool, outcome: z.enum(['Placed', 'Multiple Offers', 'Internship']), willingToSupport: bool, commitHours: bool, areas: z.array(str(60)).max(8), days: z.array(str(10)).max(7), time: str(40) }),
};
export const calendar = {
  query: z.object({ from: iso.optional(), to: iso.optional(), type: str().optional() }),
  event: z.object({ title: req(120), type: z.enum(['interview', 'meeting', 'reminder', 'mentoring', 'other']).optional(), company: str(120).optional(), start: iso, end: iso, location: str(160).optional(), link: str(300).optional(), notes: str(500).optional(), reminderMinutes: z.coerce.number().int().min(0).max(1440).optional(), jobId: str().optional(), applicationId: str().optional() }),
  patch: z.object({ title: req(120).optional(), type: z.enum(['interview', 'meeting', 'reminder', 'mentoring', 'other']).optional(), company: str(120).optional(), start: iso.optional(), end: iso.optional(), location: str(160).optional(), link: str(300).optional(), notes: str(500).optional(), reminderMinutes: z.coerce.number().int().min(0).max(1440).optional() }),
  connect: z.object({ account: z.string().trim().email().optional() }),
};
export const notifications = { query: z.object({ unread: bool.optional(), type: str().optional(), ...page }) };
