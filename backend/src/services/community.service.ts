import { badRequest, conflict, forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Obj, Rec } from '../types.js';
import { newId, nowIso, paginate } from '../utils.js';
import { getProfile } from './context.js';
import { logActivity, notify } from './notification.service.js';

export const CATEGORIES = ['Interview Experience', 'Preparation Tips', 'Technology', 'Career Growth', 'Success Stories'];

const postView = (p: Rec, userId: string, commentCount: number): Obj => ({ ...p, likes: (p.baseLikes || 0) + p.likedBy.length, liked: p.likedBy.includes(userId), bookmarked: p.bookmarkedBy.includes(userId), commentCount, mine: p.authorUserId === userId });
async function commentCounts() { const m = new Map<string, number>(); for (const c of await repo('comments').all()) m.set(c.postId, (m.get(c.postId) || 0) + 1); return m; }

export async function listPosts(userId: string, q: { category?: string; q?: string; tag?: string; mine?: boolean; bookmarked?: boolean; sort?: string; page?: number; pageSize?: number }) {
  const [posts, counts] = await Promise.all([repo('communityPosts').all(), commentCounts()]);
  const text = (q.q || '').toLowerCase();
  let items = posts.filter((p) => (!q.category || q.category === 'All Posts' || p.category === q.category) && (!text || `${p.title} ${p.body} ${p.tags.join(' ')} ${p.authorName}`.toLowerCase().includes(text)) && (!q.tag || p.tags.includes(q.tag)) && (!q.mine || p.authorUserId === userId) && (!q.bookmarked || p.bookmarkedBy.includes(userId)));
  items = items.sort((a, b) => (q.sort === 'popular' ? (b.baseLikes + b.likedBy.length) - (a.baseLikes + a.likedBy.length) : b.createdAt.localeCompare(a.createdAt)));
  const pg = paginate(items, q.page || 1, q.pageSize || 10);
  return { ...pg, items: pg.items.map((p) => postView(p, userId, counts.get(p.id) || 0)) };
}
export async function getPost(userId: string, id: string) {
  const p = await repo('communityPosts').get(id);
  if (!p) throw notFound('Post');
  await repo('communityPosts').update(id, { views: (p.views || 0) + 1 });
  const comments = (await repo('comments').find((c) => c.postId === id)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return { ...postView({ ...p, views: p.views + 1 }, userId, comments.length), comments: comments.map((c) => ({ ...c, mine: c.userId === userId })) };
}
export async function createPost(userId: string, i: { title: string; body: string; category: string; tags?: string[] }) {
  const [profile, user] = await Promise.all([getProfile(userId), repo('users').get(userId)]);
  if (!CATEGORIES.includes(i.category)) throw badRequest('Invalid category');
  const post = await repo('communityPosts').insert({ id: newId('post'), authorUserId: userId, authorName: profile.fullName, authorRole: `${profile.degree} (${profile.branch.split(' (')[1]?.replace(')', '') || profile.branch})`, authorCompany: profile.college, authorIsMentor: user?.mentorStatus === 'approved', authorColor: user?.avatarColor || '#6C47EA', mentorId: null, category: i.category, title: i.title, body: i.body, tags: (i.tags || []).slice(0, 6), baseLikes: 0, likedBy: [], bookmarkedBy: [], shares: 0, views: 0, createdAt: nowIso(), updatedAt: nowIso() });
  await logActivity(userId, { type: 'community', title: 'Published a post', subtitle: i.title, link: '/community' });
  return postView(post, userId, 0);
}
async function ownPost(userId: string, id: string) {
  const p = await repo('communityPosts').get(id);
  if (!p) throw notFound('Post');
  if (p.authorUserId !== userId) throw forbidden('You can only modify your own posts');
  return p;
}
export async function updatePost(userId: string, id: string, patch: { title?: string; body?: string; category?: string; tags?: string[] }) {
  await ownPost(userId, id);
  if (patch.category && !CATEGORIES.includes(patch.category)) throw badRequest('Invalid category');
  const upd = await repo('communityPosts').update(id, { ...patch, updatedAt: nowIso() });
  return postView(upd!, userId, await repo('comments').count((c) => c.postId === id));
}
export async function deletePost(userId: string, id: string) { await ownPost(userId, id); await repo('comments').removeWhere((c) => c.postId === id); return repo('communityPosts').remove(id); }
async function toggle(userId: string, id: string, field: 'likedBy' | 'bookmarkedBy') {
  const p = await repo('communityPosts').get(id);
  if (!p) throw notFound('Post');
  const set = new Set<string>(p[field]);
  if (set.has(userId)) set.delete(userId); else set.add(userId);
  const upd = await repo('communityPosts').update(id, { [field]: [...set] });
  if (field === 'likedBy' && set.has(userId) && p.authorUserId && p.authorUserId !== userId) await notify(p.authorUserId, { type: 'community', title: 'Post liked', message: `Someone liked your post "${p.title}".`, link: '/community' });
  return postView(upd!, userId, await repo('comments').count((c) => c.postId === id));
}
export const toggleLike = (u: string, id: string) => toggle(u, id, 'likedBy');
export const toggleBookmark = (u: string, id: string) => toggle(u, id, 'bookmarkedBy');
export async function sharePost(id: string) { const p = await repo('communityPosts').get(id); if (!p) throw notFound('Post'); const u = await repo('communityPosts').update(id, { shares: (p.shares || 0) + 1 }); return { shares: u!.shares, url: `/community?post=${id}` }; }
export async function addComment(userId: string, postId: string, content: string, parentId?: string) {
  const post = await repo('communityPosts').get(postId);
  if (!post) throw notFound('Post');
  const user = await repo('users').get(userId);
  const c = await repo('comments').insert({ id: newId('cmt'), postId, userId, authorName: user!.name, authorColor: user!.avatarColor, content, parentId: parentId || null, createdAt: nowIso() });
  if (post.authorUserId && post.authorUserId !== userId) await notify(post.authorUserId, { type: 'community', title: 'New comment', message: `${user!.name} commented on "${post.title}".`, link: '/community' });
  return { ...c, mine: true };
}
export async function deleteComment(userId: string, id: string) {
  const c = await repo('comments').get(id);
  if (!c) throw notFound('Comment');
  if (c.userId !== userId) throw forbidden();
  await repo('comments').removeWhere((x) => x.id === id || x.parentId === id);
  return true;
}
export async function sidebar(userId: string) {
  const [stories, profile, incoming] = await Promise.all([repo('communityPosts').find((p) => p.category === 'Success Stories'), getProfile(userId), incomingRequests(userId)]);
  const counts = await commentCounts();
  return { profile: { name: profile.fullName, headline: `${profile.degree} (${profile.branch.split(' (')[1]?.replace(')', '') || ''}) · Fresher`, jobResult: profile.jobResult || null }, requests: incoming.slice(0, 3), requestCount: incoming.length, stories: stories.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 2).map((p) => postView(p, userId, counts.get(p.id) || 0)) };
}

// ---------- Mentors ----------
export async function listMentors(userId: string, q: { q?: string; technology?: string; experience?: string; availability?: string; industry?: string; sort?: string; page?: number; pageSize?: number }) {
  const [mentors, requests, user] = await Promise.all([repo('mentors').all(), repo('mentorRequests').find((r) => r.requesterUserId === userId), repo('users').get(userId)]);
  const mine = new Map(requests.map((r) => [r.mentorId, r.status]));
  const text = (q.q || '').toLowerCase();
  const expOk = (y: number) => !q.experience || (q.experience === '0–1 years' ? y <= 1 : q.experience === '1–3 years' ? y > 1 && y <= 3 : q.experience === '3+ years' ? y > 3 : true);
  let items = mentors.filter((m) => m.userId !== userId && (!text || `${m.name} ${m.role} ${m.company} ${m.technologies.join(' ')}`.toLowerCase().includes(text)) && (!q.technology || m.technologies.some((t: string) => t.toLowerCase() === q.technology!.toLowerCase())) && expOk(m.yearsExperience) && (!q.availability || m.availability === q.availability) && (!q.industry || m.industry === q.industry));
  const sort = q.sort || 'relevance';
  items = items.sort((a, b) => (sort === 'rating' ? b.rating - a.rating : sort === 'mentees' ? b.mentees - a.mentees : (b.rating * 10 + b.reviews / 10 + (b.availability === 'Available' ? 5 : 0)) - (a.rating * 10 + a.reviews / 10 + (a.availability === 'Available' ? 5 : 0))));
  const tech: Record<string, number> = {};
  mentors.forEach((m) => m.technologies.forEach((t: string) => { tech[t] = (tech[t] || 0) + 1; }));
  const pg = paginate(items, q.page || 1, q.pageSize || 10);
  return { ...pg, items: pg.items.map((m) => ({ ...m, requestStatus: mine.get(m.id) || null })), popularTechnologies: Object.entries(tech).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name]) => name), facets: { industries: [...new Set(mentors.map((m) => m.industry))].sort(), technologies: Object.keys(tech).sort() }, isMentor: user?.mentorStatus === 'approved' };
}
export async function getMentor(userId: string, id: string) {
  const m = await repo('mentors').get(id);
  if (!m) throw notFound('Mentor');
  const [posts, req] = await Promise.all([repo('communityPosts').find((p) => p.mentorId === id), repo('mentorRequests').findOne((r) => r.requesterUserId === userId && r.mentorId === id)]);
  return { ...m, requestStatus: req?.status || null, posts: posts.slice(0, 5).map((p) => ({ id: p.id, title: p.title, category: p.category, createdAt: p.createdAt })) };
}
export async function connect(userId: string, mentorId: string, message: string) {
  const m = await repo('mentors').get(mentorId);
  if (!m) throw notFound('Mentor');
  if (m.userId === userId) throw badRequest('You cannot send a request to yourself');
  const dup = await repo('mentorRequests').findOne((r) => r.requesterUserId === userId && r.mentorId === mentorId && r.status === 'pending');
  if (dup) throw conflict('You already have a pending request with this mentor');
  const [profile, user] = await Promise.all([getProfile(userId), repo('users').get(userId)]);
  const req = await repo('mentorRequests').insert({ id: newId('mr'), requesterUserId: userId, requesterName: user!.name, requesterHeadline: `${profile.targetRole} · ${profile.experienceLevel}`, recipientUserId: m.userId || null, mentorId, message, status: 'pending', createdAt: nowIso() });
  if (m.userId) await notify(m.userId, { type: 'mentor', title: 'New mentorship request', message: `${user!.name} asked for your guidance.`, link: '/community' });
  await notify(userId, { type: 'mentor', title: 'Request sent', message: `Your mentorship request to ${m.name} was sent.`, link: '/community' });
  await logActivity(userId, { type: 'mentor', title: 'Mentorship request sent', subtitle: m.name, link: '/community' });
  return req;
}
async function myMentorIds(userId: string) { return (await repo('mentors').find((m) => m.userId === userId)).map((m) => m.id); }
export async function incomingRequests(userId: string) {
  const ids = await myMentorIds(userId);
  return (await repo('mentorRequests').find((r) => r.status === 'pending' && (r.recipientUserId === userId || (r.mentorId && ids.includes(r.mentorId))))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function outgoingRequests(userId: string) {
  const [reqs, mentors] = await Promise.all([repo('mentorRequests').find((r) => r.requesterUserId === userId), repo('mentors').all()]);
  const mm = new Map(mentors.map((m) => [m.id, m]));
  return reqs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => ({ ...r, mentor: r.mentorId ? mm.get(r.mentorId) : null }));
}
export async function respond(userId: string, id: string, action: 'accept' | 'decline') {
  const r = await repo('mentorRequests').get(id);
  if (!r) throw notFound('Request');
  const ids = await myMentorIds(userId);
  if (!(r.recipientUserId === userId || (r.mentorId && ids.includes(r.mentorId)))) throw forbidden();
  if (r.status !== 'pending') throw conflict(`Request already ${r.status}`);
  const status = action === 'accept' ? 'accepted' : 'declined';
  const upd = await repo('mentorRequests').update(id, { status, respondedAt: nowIso() });
  const me = await repo('users').get(userId);
  if (r.requesterUserId) await notify(r.requesterUserId, { type: 'mentor', title: `Request ${status}`, message: `${me!.name} ${status} your mentorship request.`, link: '/community' });
  await logActivity(userId, { type: 'mentor', title: `Mentorship request ${status}`, subtitle: r.requesterName, link: '/community' });
  return upd;
}
export async function cancelRequest(userId: string, id: string) {
  const r = await repo('mentorRequests').get(id);
  if (!r || r.requesterUserId !== userId) throw notFound('Request');
  if (r.status !== 'pending') throw badRequest('Only pending requests can be cancelled');
  return repo('mentorRequests').update(id, { status: 'cancelled' });
}

// ---------- Become a mentor ----------
export interface MentorForm { currentRole: string; company: string; yearsExperience: string; domain: string; crackedInterview: boolean; outcome: string; willingToSupport: boolean; commitHours: boolean; areas: string[]; days: string[]; time: string }
export function checkEligibility(f: MentorForm) {
  const checks = [
    { key: 'cracked', ok: f.crackedInterview, label: 'Cracked an interview and joined a job using AI Career Accelerator', fail: 'You need to have cracked an interview and joined a job through the platform' },
    { key: 'outcome', ok: ['Placed', 'Multiple Offers', 'Internship'].includes(f.outcome), label: 'Valid interview outcome', fail: 'Select a valid interview outcome' },
    { key: 'willing', ok: f.willingToSupport, label: 'Willing to mentor and support juniors', fail: 'Willingness to support juniors is required' },
    { key: 'commit', ok: f.commitHours, label: 'Can commit 1–2 hours per week', fail: 'A commitment of at least 1–2 hours per week is required' },
    { key: 'areas', ok: f.areas.length > 0, label: 'Selected mentoring areas', fail: 'Select at least one area you can mentor in' },
    { key: 'availability', ok: f.days.length > 0 && !!f.time, label: 'Provided availability', fail: 'Choose preferred days and time' },
  ];
  return { eligible: checks.every((c) => c.ok), passed: checks.filter((c) => c.ok).map((c) => c.label), reasons: checks.filter((c) => !c.ok).map((c) => c.fail) };
}
export async function applyMentor(userId: string, f: MentorForm) {
  const user = await repo('users').get(userId);
  if (user!.mentorStatus === 'approved') throw conflict('You are already an approved mentor');
  const elig = checkEligibility(f);
  const status = elig.eligible ? 'approved' : 'rejected';
  const app = await repo('mentorApplications').insert({ id: newId('ma'), userId, ...f, eligibility: { eligible: elig.eligible, reasons: elig.eligible ? elig.passed : elig.reasons }, status, createdAt: nowIso() });
  if (elig.eligible) {
    const profile = await getProfile(userId);
    await repo('users').update(userId, { mentorStatus: 'approved' });
    const tech = [f.domain, ...profile.skills.slice(0, 3).map((s: any) => s.name)];
    await repo('mentors').insert({ id: newId('m'), userId, name: user!.name, role: f.currentRole, company: f.company, yearsExperience: parseFloat(f.yearsExperience) || 0, expertise: tech.slice(0, 2), technologies: tech, industry: f.domain === 'Design' ? 'Design' : 'Software', mentees: 0, rating: 5, reviews: 0, availability: 'Available', bio: `${user!.name} mentors on ${f.areas.join(', ')}.`, hiredVia: true, avatarColor: user!.avatarColor, languages: ['English'], joinedAt: nowIso(), schedule: { days: f.days, time: f.time } });
    await notify(userId, { type: 'mentor', title: 'You are now a mentor!', message: 'Your mentor application was approved. Juniors can now connect with you.', link: '/community' });
    await logActivity(userId, { type: 'mentor', title: 'Became a mentor', subtitle: `${f.currentRole} at ${f.company}`, link: '/community' });
  } else {
    await notify(userId, { type: 'mentor', title: 'Mentor application not approved', message: elig.reasons[0], link: '/community' });
  }
  return { application: app, eligibility: elig, mentorStatus: elig.eligible ? 'approved' : 'none' };
}
export async function myMentorApplication(userId: string) {
  const apps = (await repo('mentorApplications').find((a) => a.userId === userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const user = await repo('users').get(userId);
  return { mentorStatus: user?.mentorStatus || 'none', latest: apps[0] || null, history: apps };
}
