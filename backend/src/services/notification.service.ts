import { repo } from '../repositories/index.js';
import { newId, nowIso } from '../utils.js';

export type NotifType = 'interview' | 'application' | 'job' | 'mentor' | 'resume' | 'assessment' | 'community' | 'system';

export async function notify(userId: string, n: { type: NotifType; title: string; message: string; link?: string }) {
  return repo('notifications').insert({ id: newId('nt'), userId, type: n.type, title: n.title, message: n.message, link: n.link || '', read: false, createdAt: nowIso() });
}
export async function logActivity(userId: string, a: { type: string; title: string; subtitle: string; link?: string }) {
  return repo('recentActivities').insert({ id: newId('ra'), userId, type: a.type, title: a.title, subtitle: a.subtitle, at: nowIso(), link: a.link || '' });
}

export async function listNotifications(userId: string, q: { unread?: boolean; type?: string; page?: number; pageSize?: number }) {
  await dueReminders(userId);
  let items = (await repo('notifications').find((n) => n.userId === userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unreadCount = items.filter((n) => !n.read).length;
  if (q.unread) items = items.filter((n) => !n.read);
  if (q.type) items = items.filter((n) => n.type === q.type);
  const total = items.length;
  const pageSize = q.pageSize || 20;
  const page = q.page || 1;
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total, unreadCount, page, pageSize };
}
export async function unreadCount(userId: string) {
  await dueReminders(userId);
  return repo('notifications').count((n) => n.userId === userId && !n.read);
}
export async function markRead(userId: string, id: string, read = true) {
  const n = await repo('notifications').get(id);
  if (!n || n.userId !== userId) return undefined;
  return repo('notifications').update(id, { read });
}
export async function markAllRead(userId: string) {
  const items = await repo('notifications').find((n) => n.userId === userId && !n.read);
  for (const n of items) await repo('notifications').update(n.id, { read: true });
  return items.length;
}
export async function removeNotification(userId: string, id: string) {
  const n = await repo('notifications').get(id);
  if (!n || n.userId !== userId) return false;
  return repo('notifications').remove(id);
}

/** Creates reminder notifications for events starting within their reminder window (idempotent). */
export async function dueReminders(userId: string) {
  const now = Date.now();
  const events = await repo('calendarEvents').find((e) => e.userId === userId && e.status !== 'cancelled' && !e.reminderSentAt && e.reminderMinutes > 0);
  const created = [];
  for (const e of events) {
    const start = new Date(e.start).getTime();
    if (start > now && start - now <= e.reminderMinutes * 60000) {
      await repo('calendarEvents').update(e.id, { reminderSentAt: nowIso() });
      created.push(await notify(userId, { type: 'interview', title: 'Upcoming: ' + e.title, message: `${e.title}${e.company ? ' with ' + e.company : ''} starts at ${new Date(e.start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.`, link: '/calendar' }));
    }
  }
  return created;
}
