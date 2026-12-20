import { notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Rec } from '../types.js';

export async function getProfile(userId: string): Promise<Rec> {
  const p = await repo('studentProfiles').findOne((x) => x.userId === userId);
  if (!p) throw notFound('Student profile');
  return p;
}
export async function getPrefs(userId: string): Promise<Rec> {
  const p = await repo('careerPreferences').findOne((x) => x.userId === userId);
  if (p) return p;
  return repo('careerPreferences').insert({ id: `cp_${userId}`, userId, locations: [], roles: [], salaryMin: 0, salaryMax: 5000000, jobTypes: ['Full-time'], workModes: ['Hybrid', 'On-site', 'Remote'], experienceLevel: 'Fresher', industries: [], openToAbroad: false, autoApply: { enabled: false, weeklyLimit: 20, minMatchScore: 85 }, updatedAt: new Date().toISOString() });
}
export async function primaryResume(userId: string): Promise<Rec | undefined> {
  const rs = (await repo('resumes').find((r) => r.userId === userId)).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || b.updatedAt.localeCompare(a.updatedAt));
  return rs[0];
}
export const weekStart = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};
export async function weeklyUsage(userId: string) {
  const ws = weekStart().getTime();
  const used = await repo('jobApplications').count((a) => a.userId === userId && a.status !== 'Withdrawn' && new Date(a.appliedAt).getTime() >= ws);
  const prefs = await getPrefs(userId);
  const profile = await getProfile(userId).catch(() => null);
  const limit = prefs.autoApply?.weeklyLimit || profile?.weeklyApplyLimit || 20;
  return { used, limit };
}
