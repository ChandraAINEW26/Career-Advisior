import path from 'node:path';
import fs from 'node:fs';
import { config } from '../config.js';
import { JsonRepository } from './JsonRepository.js';
import type { Repository } from './Repository.js';
import type { Rec, User } from '../types.js';

/** Collections shipped in data/seed. Runtime-only collections (sessions, passwordResets, uploads) start empty. */
export const SEEDED = ['users', 'studentProfiles', 'careerPreferences', 'skills', 'careerRoadmaps', 'companies', 'jobs', 'savedJobs', 'jobApplications', 'resumes', 'coverLetters', 'atsAnalysis', 'jobDescriptionMatches', 'chatSessions', 'chatMessages', 'interviewQuestions', 'interviewSessions', 'interviewReports', 'codingProblems', 'codingTestCases', 'codingSubmissions', 'codingSessions', 'codingReports', 'learningResources', 'preparationPlans', 'mentors', 'mentorRequests', 'mentorApplications', 'communityPosts', 'comments', 'calendarEvents', 'notifications', 'recentActivities', 'settings'] as const;
export const RUNTIME_ONLY = ['sessions', 'passwordResets', 'uploads', 'learningProgress', 'coachAttachments'] as const;

type Name = (typeof SEEDED)[number] | (typeof RUNTIME_ONLY)[number];
const cache = new Map<string, Repository<any>>();

export function repo<T extends Rec = Rec>(name: Name): Repository<T> {
  let r = cache.get(name);
  if (!r) {
    fs.mkdirSync(config.dataDir, { recursive: true });
    r = new JsonRepository<T>(path.join(config.dataDir, `${name}.json`), path.join(config.seedDir, `${name}.json`));
    cache.set(name, r);
  }
  return r as Repository<T>;
}
export const db = {
  users: () => repo<User>('users'),
};
export function uploadsDir() {
  const d = path.join(config.dataDir, 'uploads');
  fs.mkdirSync(d, { recursive: true });
  return d;
}
