import { badRequest, forbidden, notFound } from '../errors.js';
import { repo } from '../repositories/index.js';
import type { Obj, Rec } from '../types.js';
import { newId, nowIso } from '../utils.js';
import { logActivity, notify } from './notification.service.js';
import { getSettings, updateSettings } from './profile.service.js';

/** Integration-ready adapter contract. Replace the simulated adapters with Microsoft Graph / Google Calendar API clients. */
export interface CalendarProvider {
  id: 'outlook' | 'gmail';
  label: string;
  connect(userId: string, account: string): Promise<{ account: string }>;
  pull(userId: string): Promise<Omit<Rec, 'id'>[]>;
  push(event: Rec): Promise<{ externalId: string }>;
}
const dayAt = (offset: number, h: number, m = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(h, m, 0, 0); return d; };
class SimulatedProvider implements CalendarProvider {
  constructor(public id: 'outlook' | 'gmail', public label: string, private feed: () => { key: string; title: string; type: string; start: Date; mins: number }[]) {}
  async connect(_u: string, account: string) { return { account }; }
  async pull(userId: string) { return this.feed().map((f) => ({ userId, title: f.title, company: '', type: f.type, jobId: null, applicationId: null, start: f.start.toISOString(), end: new Date(f.start.getTime() + f.mins * 60000).toISOString(), location: 'Synced calendar', link: '', notes: `Imported from ${this.label} (simulated)`, reminderMinutes: 15, source: this.id, externalId: `${this.id}:${f.key}`, status: 'scheduled', createdAt: nowIso() })); }
  async push(e: Rec) { return { externalId: `${this.id}:${e.id}` }; }
}
const providers: Record<string, CalendarProvider> = {
  outlook: new SimulatedProvider('outlook', 'Outlook', () => [{ key: 'placement-brief', title: 'Placement cell briefing', type: 'meeting', start: dayAt(2, 15), mins: 45 }, { key: 'dept-seminar', title: 'Department seminar', type: 'meeting', start: dayAt(4, 11), mins: 60 }]),
  gmail: new SimulatedProvider('gmail', 'Gmail', () => [{ key: 'peer-mock', title: 'Peer mock interview', type: 'other', start: dayAt(1, 18), mins: 45 }, { key: 'mentor-qna', title: 'Mentor Q&A session', type: 'mentoring', start: dayAt(3, 17, 30), mins: 60 }]),
};
const getProvider = (id: string) => { const p = providers[id]; if (!p) throw badRequest('Unknown calendar provider'); return p; };

export async function listEvents(userId: string, q: { from?: string; to?: string; type?: string }) {
  let items = await repo('calendarEvents').find((e) => e.userId === userId && e.status !== 'cancelled');
  if (q.from) items = items.filter((e) => e.end >= q.from!);
  if (q.to) items = items.filter((e) => e.start <= q.to!);
  if (q.type) items = items.filter((e) => (q.type === 'interview' ? e.type === 'interview' : true));
  return items.sort((a, b) => a.start.localeCompare(b.start));
}
async function own(userId: string, id: string) {
  const e = await repo('calendarEvents').get(id);
  if (!e) throw notFound('Event');
  if (e.userId !== userId) throw forbidden();
  return e;
}
export async function getEvent(userId: string, id: string) { return own(userId, id); }
function checkRange(start: string, end: string) {
  if (new Date(end) <= new Date(start)) throw badRequest('End time must be after start time');
}
export async function createEvent(userId: string, i: Obj) {
  checkRange(i.start, i.end);
  const ev = await repo('calendarEvents').insert({ id: newId('ev'), userId, title: i.title, company: i.company || '', type: i.type || 'meeting', jobId: i.jobId || null, applicationId: i.applicationId || null, start: new Date(i.start).toISOString(), end: new Date(i.end).toISOString(), location: i.location || 'Online', link: i.link || '', notes: i.notes || '', reminderMinutes: i.reminderMinutes ?? 30, source: 'app', status: 'scheduled', createdAt: nowIso() });
  await logActivity(userId, { type: 'calendar', title: 'Event created', subtitle: ev.title, link: '/calendar' });
  await pushToConnected(userId, ev);
  return ev;
}
export async function updateEvent(userId: string, id: string, patch: Obj) {
  const e = await own(userId, id);
  const start = patch.start ? new Date(patch.start).toISOString() : e.start;
  const end = patch.end ? new Date(patch.end).toISOString() : e.end;
  checkRange(start, end);
  const next: Obj = { ...patch, start, end };
  if (start !== e.start) next.reminderSentAt = null;
  return repo('calendarEvents').update(id, next);
}
export async function deleteEvent(userId: string, id: string) {
  const e = await own(userId, id);
  if (e.applicationId) {
    const a = await repo('jobApplications').get(e.applicationId);
    if (a && a.interviewEventId === id) await repo('jobApplications').update(a.id, { interviewEventId: null, status: a.status === 'Interview Scheduled' ? 'In Review' : a.status, nextStep: 'Shortlisting in progress' });
  }
  return repo('calendarEvents').remove(id);
}
async function pushToConnected(userId: string, ev: Rec) {
  const s = await getSettings(userId);
  for (const id of ['outlook', 'gmail']) if (s.calendarSync?.[id]?.connected) await providers[id].push(ev);
}

export async function syncStatus(userId: string) { const s = await getSettings(userId); return { outlook: s.calendarSync.outlook, gmail: s.calendarSync.gmail, simulated: true }; }
export async function connectProvider(userId: string, id: string, account?: string) {
  const p = getProvider(id);
  const s = await getSettings(userId);
  const user = await repo('users').get(userId);
  const acc = account || (id === 'gmail' ? user!.email.replace(/@.*/, '@gmail.com') : user!.email.replace(/@.*/, '@outlook.com'));
  await p.connect(userId, acc);
  await updateSettings(userId, { calendarSync: { ...s.calendarSync, [id]: { connected: true, lastSync: null, account: acc } } });
  return syncProvider(userId, id);
}
export async function disconnectProvider(userId: string, id: string) {
  getProvider(id);
  const s = await getSettings(userId);
  await updateSettings(userId, { calendarSync: { ...s.calendarSync, [id]: { connected: false, lastSync: null, account: '' } } });
  return syncStatus(userId);
}
export async function syncProvider(userId: string, id: string) {
  const p = getProvider(id);
  const s = await getSettings(userId);
  if (!s.calendarSync[id]?.connected) throw badRequest(`${p.label} is not connected`);
  const pulled = await p.pull(userId);
  const existing = await repo('calendarEvents').find((e) => e.userId === userId && e.externalId);
  let imported = 0;
  for (const e of pulled) if (!existing.some((x) => x.externalId === e.externalId)) { await repo('calendarEvents').insert({ id: newId('ev'), ...e }); imported++; }
  await updateSettings(userId, { calendarSync: { ...s.calendarSync, [id]: { ...s.calendarSync[id], lastSync: nowIso() } } });
  if (imported) await notify(userId, { type: 'system', title: `${p.label} calendar synced`, message: `${imported} new event(s) imported (simulated sync).`, link: '/calendar' });
  return { provider: id, imported, status: await syncStatus(userId), simulated: true };
}
