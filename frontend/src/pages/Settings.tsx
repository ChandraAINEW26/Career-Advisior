import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AiBadge, Button, Card, ErrorState, Field, Input, PageHeader, PageLoader, Select, SectionTitle, Switch } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';

const NOTIF: [string, string][] = [['email', 'Email notifications'], ['push', 'Push notifications'], ['interviewReminders', 'Interview reminders'], ['jobAlerts', 'New job alerts'], ['mentorRequests', 'Mentor requests'], ['communityActivity', 'Community activity'], ['weeklyDigest', 'Weekly progress digest']];
export default function Settings() {
  const { data, error, loading, reload } = useApi<any>(() => api.get('/settings'));
  const ai = useApi<any>(() => api.get('/ai/status'));
  const sessions = useApi<any[]>(() => api.get('/auth/sessions'));
  const [s, setS] = useState<any>(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwErr, setPwErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setS(data); }, [data]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !s) return <PageLoader />;
  const save = async () => { setBusy(true); try { await api.put('/settings', { language: s.language, timezone: s.timezone, notifications: s.notifications, privacy: s.privacy, ai: s.ai }); toast.success('Settings saved'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const changePw = async () => {
    setPwErr('');
    if (pw.newPassword.length < 8 || !/[A-Z]/.test(pw.newPassword) || !/[a-z]/.test(pw.newPassword) || !/\d/.test(pw.newPassword)) return setPwErr('New password needs 8+ characters with upper-case, lower-case and a digit.');
    try { await api.post('/auth/change-password', pw); toast.success('Password changed. Other sessions were signed out.'); setPw({ currentPassword: '', newPassword: '' }); void sessions.refetch(); } catch (e) { setPwErr(errMsg(e)); }
  };
  return (
    <div className="max-w-4xl">
      <PageHeader title="Settings" sub="Manage notifications, privacy, AI mode and account security." actions={<Button loading={busy} onClick={save}>Save changes</Button>} />
      <div className="space-y-5">
        <Card className="p-5"><SectionTitle title="General" />
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Language"><Select value={s.language} onChange={(e) => setS({ ...s, language: e.target.value })} options={['English', 'Hindi', 'Telugu']} /></Field><Field label="Time zone"><Select value={s.timezone} onChange={(e) => setS({ ...s, timezone: e.target.value })} options={['Asia/Kolkata', 'UTC', 'Europe/London', 'America/New_York', 'Asia/Singapore']} /></Field></div>
        </Card>
        <Card className="p-5"><SectionTitle title="Notifications" />
          <ul className="divide-y divide-[#F0ECFB]">{NOTIF.map(([k, label]) => <li key={k} className="flex items-center justify-between py-2.5 text-sm"><span>{label}</span><Switch label={label} checked={!!s.notifications[k]} onChange={(v) => setS({ ...s, notifications: { ...s.notifications, [k]: v } })} /></li>)}</ul>
        </Card>
        <Card className="p-5"><SectionTitle title="Privacy" />
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Profile visibility"><Select value={s.privacy.profileVisibility} onChange={(e) => setS({ ...s, privacy: { ...s.privacy, profileVisibility: e.target.value } })} options={[{ value: 'public', label: 'Public' }, { value: 'mentors', label: 'Mentors only' }, { value: 'private', label: 'Private' }]} /></Field>
            <div className="flex items-center justify-between rounded-xl border border-[#ECE8FB] p-3 text-sm"><span>Show my activity in the community</span><Switch label="Show in community" checked={!!s.privacy.showInCommunity} onChange={(v) => setS({ ...s, privacy: { ...s.privacy, showInCommunity: v } })} /></div></div>
        </Card>
        <Card className="p-5"><SectionTitle title="AI provider" />
          <div className="space-y-2 text-sm"><div className="flex items-center gap-2">Current mode: <AiBadge meta={ai.data ? { mode: ai.data.effectiveMode, label: ai.data.label, simulated: ai.data.effectiveMode === 'mock' } : null} /></div>
            <p className="text-ink-500">The provider (OpenAI, Azure OpenAI or Anthropic) is configured on the server through environment variables; with no key the app runs in Mock mode using built-in deterministic AI engines. API keys are never exposed to the browser.</p>
            <Field label="Preference"><Select value={s.ai.mode} onChange={(e) => setS({ ...s, ai: { mode: e.target.value } })} options={[{ value: 'auto', label: 'Auto – use live AI when configured' }, { value: 'mock', label: 'Always use Mock (simulated) mode' }]} /></Field></div>
        </Card>
        <Card className="p-5"><SectionTitle title="Connected calendars" /><p className="text-sm text-ink-500">Outlook and Gmail sync (simulated adapters): {Object.entries(s.calendarSync || {}).map(([k, v]: any) => `${k} ${v.connected ? 'connected' : 'not connected'}`).join(' · ')}. Manage them from the <Link to="/calendar" className="link">Calendar</Link>.</p></Card>
        <Card className="p-5"><SectionTitle title="Change password" />
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Current password"><Input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field><Field label="New password" error={pwErr}><Input type="password" autoComplete="new-password" invalid={!!pwErr} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field></div>
          <Button className="mt-3" variant="outline" disabled={!pw.currentPassword || !pw.newPassword} onClick={changePw}>Update password</Button>
        </Card>
        <Card className="p-5"><SectionTitle title="Active sessions" />
          <ul className="divide-y divide-[#F0ECFB] text-sm">{(sessions.data || []).map((x: any) => <li key={x.id} className="flex items-center justify-between py-2"><span>{x.userAgent || 'Browser session'} · since {new Date(x.createdAt).toLocaleString('en-IN')}{x.current && <b className="ml-2 text-emerald-600">this device</b>}</span>{!x.current && <Button size="sm" variant="ghost" onClick={async () => { await api.del(`/auth/sessions/${x.id}`); toast.success('Session revoked'); void sessions.refetch(); }}>Revoke</Button>}</li>)}</ul>
        </Card>
      </div>
    </div>
  );
}
