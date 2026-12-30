import { findSkills } from '../ai/text.js';
import { config } from '../config.js';
import { badRequest, conflict } from '../errors.js';
import { logger } from '../logger.js';
import { repo } from '../repositories/index.js';
import type { Rec } from '../types.js';
import { newId, nowIso } from '../utils.js';
import { matchingProfile, primaryResume } from './context.js';
import { logActivity } from './notification.service.js';

/**
 * Real job adverts from the Adzuna search API.
 * Adzuna's terms (developer.adzuna.com/docs/terms_of_service) allow free display only on a public page with attribution;
 * listings behind a login need a commercial licence. So these routes stay public, adverts are never copied into the
 * private Jobs list, no totals are published, and salaries estimated by Adzuna are not shown.
 */
export interface LiveJob { id: string; title: string; company: string; location: string; snippet: string; url: string; postedAt: string; salary: { min: number; max: number } | null; type: string; skills: string[] }
interface Page { jobs: LiveJob[]; hasMore: boolean; fetchedAt: string }

const PAGE_SIZE = 50;
const FRESH_MS = 3 * 3600_000;
const STALE_MS = 24 * 3600_000;
const cache = new Map<string, { at: number; page: Page }>();
const pending = new Map<string, Promise<Page>>();
let day = '';
let calls = 0;
export function resetLiveJobs() { cache.clear(); pending.clear(); day = ''; }

const plain = (s: unknown) => String(s ?? '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** Only links to an Adzuna site are ever shown or stored. */
export function adzunaUrl(raw: unknown): string | undefined {
  try {
    const u = new URL(String(raw));
    if (!/^https?:$/.test(u.protocol) || u.username || !/(^|\.)adzuna\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(u.hostname)) return undefined;
    u.protocol = 'https:';
    return u.href;
  } catch { return undefined; }
}
const SENIOR = /\b(senior|snr|sr|lead|principal|staff|manager|head|director|president|[as]?vp|chief|architect|expert)\b/i;
const YEARS = /\b(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years|yrs)\b/gi;
/** True when the title is a senior one or the text asks for 4 or more years. Adverts are short extracts, so some will slip through. */
export const isSenior = (title: string, text: string) => SENIOR.test(title) || [...text.matchAll(YEARS)].some((m) => Number(m[1]) >= 4 && Number(m[1]) <= 25);
/** "R", "C" and "Go" also occur as ordinary letters and words; keep them only where they sit in a list of technologies. */
async function advertSkills(text: string) {
  const inList = (s: string) => new RegExp(`(?:[,/(;:]|\\b(?:and|or|using|in|with))\\s*${s}\\s*(?:[,/);]|(?:and|or|programming|language|developer)\\b)`).test(text);
  return (await findSkills(text)).filter((s) => !['R', 'C', 'Go'].includes(s) || inList(s) || (s === 'Go' && /\bgolang\b/i.test(text)));
}
async function toJob(r: any): Promise<LiveJob | undefined> {
  const url = adzunaUrl(r.redirect_url); const title = plain(r.title);
  if (!url || !title || !r.id) return undefined;
  const snippet = plain(r.description).slice(0, 500);
  const known = String(r.salary_is_predicted) !== '1' && Number(r.salary_min) > 0;
  return {
    id: String(r.id), title: title.slice(0, 160), company: plain(r.company?.display_name).slice(0, 120) || 'Company not stated', location: plain(r.location?.display_name).slice(0, 120), snippet, url,
    postedAt: r.created || '', salary: known ? { min: Number(r.salary_min), max: Number(r.salary_max) || Number(r.salary_min) } : null,
    type: [r.contract_time === 'full_time' ? 'Full-time' : r.contract_time === 'part_time' ? 'Part-time' : '', r.contract_type === 'contract' ? 'Contract' : ''].filter(Boolean).join(' · '), skills: await advertSkills(`${title}. ${snippet}`),
  };
}
async function fetchPage(what: string, where: string, page: number): Promise<Page> {
  const a = config.adzuna;
  const q = new URLSearchParams({ app_id: a.appId, app_key: a.appKey, results_per_page: String(PAGE_SIZE), what, max_days_old: '30' });
  if (where) q.set('where', where);
  const res = await fetch(`${a.baseUrl}/jobs/${a.country}/search/${page}?${q}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15_000) });
  // The address holds the key, so only the status is ever logged.
  if (!res.ok) throw new Error(`Adzuna HTTP ${res.status}`);
  const body: any = await res.json();
  const seen = new Set<string>();
  const jobs = (await Promise.all((body.results || []).map(toJob))).filter((j): j is LiveJob => {
    if (!j) return false;
    const same = `${j.title}|${j.company}|${j.location}`.toLowerCase(); // agencies often post one job several times
    return !seen.has(same) && !!seen.add(same);
  });
  return { jobs, hasMore: page * PAGE_SIZE < Number(body.count || 0), fetchedAt: nowIso() };
}

export const liveJobsConfigured = () => !!(config.adzuna.appId && config.adzuna.appKey);
/** All levels are cached together; hiding senior roles is applied afterwards, so switching it costs no extra search. */
export async function searchLiveJobs(q: { what?: string; where?: string; page?: number; level?: 'entry' | 'any' }) {
  const r = await search(q);
  return q.level === 'any' ? r : { ...r, jobs: r.jobs.filter((j) => !isSenior(j.title, j.snippet)) };
}
async function search(q: { what?: string; where?: string; page?: number }) {
  const what = (q.what || 'software developer').trim(); const where = (q.where || '').trim(); const page = q.page || 1;
  const base = { what, where, page, jobs: [] as LiveJob[], hasMore: false, fetchedAt: null as string | null };
  if (!liveJobsConfigured()) return { ...base, status: 'not_configured' as const };
  const key = `${what.toLowerCase()}|${where.toLowerCase()}|${page}`;
  const hit = cache.get(key); const age = hit ? Date.now() - hit.at : Infinity;
  if (hit && age < FRESH_MS) return { ...base, ...hit.page, status: 'ok' as const };
  const older = hit && age < STALE_MS ? { ...base, ...hit.page, status: 'ok' as const } : undefined;
  try {
    let run = pending.get(key);
    if (!run) {
      const today = nowIso().slice(0, 10);
      if (today !== day) { day = today; calls = 0; }
      if (calls >= config.adzuna.dailyLimit) return older || { ...base, status: 'limit' as const };
      calls++;
      run = fetchPage(what, where, page).finally(() => pending.delete(key));
      pending.set(key, run);
    }
    const fresh = await run;
    if (cache.size > 300) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), page: fresh });
    return { ...base, ...fresh, status: 'ok' as const };
  } catch (e) {
    logger.warn('Live job search failed', { error: (e as Error).message });
    return older || { ...base, status: 'unavailable' as const };
  }
}

/** What a signed-in student needs to compare adverts on the public page with their own skills. */
export async function liveJobContext(userId: string) {
  const [profile, apps] = await Promise.all([matchingProfile(userId), repo('jobApplications').find((a) => a.userId === userId && a.appliedVia === 'external')]);
  return { role: profile.targetRole as string, city: String(profile.location || '').split(',')[0].trim(), skills: profile.skills.map((s: any) => s.name as string), tracked: apps.filter((a) => a.status !== 'Withdrawn').map((a) => a.jobId as string) };
}
/** Records that the student applied on the employer's site. Keeps only what the tracker shows, not the advert text. */
export async function trackLiveJob(userId: string, j: { id: string; title: string; company: string; location?: string; url: string; matchScore?: number }): Promise<Rec> {
  const url = adzunaUrl(j.url);
  if (!url) throw badRequest('This does not look like an Adzuna job link');
  const jobId = `adz_${j.id}`;
  if (await repo('jobApplications').findOne((a) => a.userId === userId && a.jobId === jobId && a.status !== 'Withdrawn')) throw conflict('This job is already in My Applications');
  const at = nowIso();
  const app = await repo('jobApplications').insert({
    id: newId('app'), userId, jobId, companyId: null, external: { title: j.title, company: j.company, location: j.location || '', url, source: 'Adzuna' }, resumeId: (await primaryResume(userId))?.id || null, coverLetterId: null,
    status: 'Applied', appliedVia: 'external', appliedAt: at, updatedAt: at, nextStep: 'Awaiting update', matchScore: j.matchScore ?? null, tailored: false, timeline: [{ status: 'Applied', at, note: 'Applied on the employer or job site, found through Adzuna' }], interviewEventId: null, notes: '',
  });
  await logActivity(userId, { type: 'application', title: 'Application tracked', subtitle: `${j.title} – ${j.company}`, link: '/applications' });
  return app;
}
