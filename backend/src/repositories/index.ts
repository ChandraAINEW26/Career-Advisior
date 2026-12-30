import path from 'node:path';
import fs from 'node:fs';
import { config } from '../config.js';
import { JsonRepository } from './JsonRepository.js';
import { PostgresRepository } from './PostgresRepository.js';
import { query, ready, registerCollections } from './postgres.js';
import type { Repository } from './Repository.js';
import type { Rec, User } from '../types.js';

/** Collections shipped in data/seed. Runtime-only collections (sessions, passwordResets, uploads) start empty. */
export const SEEDED = ['users', 'studentProfiles', 'careerPreferences', 'skills', 'careerRoadmaps', 'companies', 'jobs', 'savedJobs', 'jobApplications', 'resumes', 'coverLetters', 'atsAnalysis', 'jobDescriptionMatches', 'chatSessions', 'chatMessages', 'interviewQuestions', 'interviewSessions', 'interviewReports', 'codingProblems', 'codingTestCases', 'codingSubmissions', 'codingSessions', 'codingReports', 'learningResources', 'preparationPlans', 'mentors', 'mentorRequests', 'mentorApplications', 'communityPosts', 'comments', 'calendarEvents', 'notifications', 'recentActivities', 'settings'] as const;
export const RUNTIME_ONLY = ['sessions', 'passwordResets', 'uploads', 'learningProgress', 'coachAttachments'] as const;

type Name = (typeof SEEDED)[number] | (typeof RUNTIME_ONLY)[number];
const cache = new Map<string, Repository<any>>();
registerCollections(SEEDED, RUNTIME_ONLY);
export const storageKind = config.databaseUrl ? 'postgres' : 'json';
/** Connects and prepares the schema up front, so a bad DATABASE_URL fails at boot rather than on the first request. */
export async function initStorage() { if (config.databaseUrl) await ready(); }

export function repo<T extends Rec = Rec>(name: Name): Repository<T> {
  let r = cache.get(name);
  if (!r) {
    if (config.databaseUrl) r = new PostgresRepository<T>(name);
    else {
      fs.mkdirSync(config.dataDir, { recursive: true });
      r = new JsonRepository<T>(path.join(config.dataDir, `${name}.json`), path.join(config.seedDir, `${name}.json`));
    }
    cache.set(name, r);
  }
  return r as Repository<T>;
}
export const db = {
  users: () => repo<User>('users'),
};
function uploadsDir() {
  const d = path.join(config.dataDir, 'uploads');
  fs.mkdirSync(d, { recursive: true });
  return d;
}
export async function saveFile(name: string, content: Buffer) {
  if (config.databaseUrl) await query('INSERT INTO app_files (name, content) VALUES ($1, $2)', [name, content]);
  else fs.writeFileSync(path.join(uploadsDir(), name), content);
}
export async function readFile(name: string): Promise<Buffer | undefined> {
  if (config.databaseUrl) return (await query('SELECT content FROM app_files WHERE name = $1', [name])).rows[0]?.content;
  const f = path.join(uploadsDir(), name);
  return fs.existsSync(f) ? fs.readFileSync(f) : undefined;
}
