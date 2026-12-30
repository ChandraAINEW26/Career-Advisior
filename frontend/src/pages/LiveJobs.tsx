import { CheckCircle2, Clock, ExternalLink, MapPin, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import JobSearchLinks from '@/features/jobs/JobSearchLinks';
import { Badge, Button, Card, EmptyState, ErrorState, Input, PageHeader, Skeleton } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/ui';
import { fmtDate, salaryRange, timeAgo } from '@/utils/format';

const MESSAGES: Record<string, [string, string]> = {
  not_configured: ['Live jobs are not switched on yet', 'The site owner needs to add Adzuna keys on the server. Until then, use the LinkedIn and Naukri links above.'],
  limit: ["Today's live job searches are used up", 'Recent searches still work. Try again tomorrow, or use the LinkedIn and Naukri links above.'],
  unavailable: ['Live jobs are not available right now', 'The job service did not respond. Try again in a few minutes.'],
};
/** Required on every advert by Adzuna's terms: the word "Adzuna", at least 116 × 23 px, linked to its local site. */
const AdzunaLabel = () => <span className="inline-flex h-7 min-w-[120px] items-center justify-center gap-1 rounded-lg border border-[#ECE8FB] px-2 text-xs text-ink-500">Jobs by <a href="https://www.adzuna.in" target="_blank" rel="noreferrer" className="text-sm font-bold text-emerald-700 underline">Adzuna</a></span>;

export default function LiveJobs() {
  const user = useAuth((s) => s.user);
  const [sp, setSp] = useSearchParams();
  const me = useApi<any>(() => api.get('/live-jobs/me'), [user?.id], { enabled: !!user });
  const waiting = !!user && !me.data && !me.error;
  const what = sp.get('what') || me.data?.role || 'Software Developer';
  const where = sp.get('where') ?? me.data?.city ?? '';
  const level = sp.get('level') === 'all' ? 'all' : 'entry';
  const page = Math.min(10, Math.max(1, Number(sp.get('page')) || 1));
  const [f, setF] = useState({ what, where });
  useEffect(() => { setF({ what, where }); }, [what, where]);
  const { data, error, loading, reload } = useApi<any>(() => api.get('/live-jobs', { what, where, page, level: level === 'all' ? 'any' : 'entry' }), [what, where, page, level], { enabled: !waiting });
  const [asked, setAsked] = useState(''); const [busy, setBusy] = useState(''); const [added, setAdded] = useState<string[]>([]);
  const go = (n: { what: string; where: string; page?: number; level?: string }) => { const lv = n.level ?? level; setSp({ what: n.what, where: n.where, ...(lv === 'all' ? { level: 'all' } : {}), ...(n.page && n.page > 1 ? { page: String(n.page) } : {}) }); window.scrollTo({ top: 0 }); };
  const mine = new Set<string>((me.data?.skills || []).map((s: string) => s.toLowerCase()));
  const tracked = (id: string) => added.includes(id) || me.data?.tracked.includes(`adz_${id}`);
  const track = async (j: any) => {
    setBusy(j.id);
    const have = j.skills.filter((s: string) => mine.has(s.toLowerCase())).length;
    try { await api.post('/live-jobs/track', { id: j.id, title: j.title, company: j.company, location: j.location, url: j.url, ...(j.skills.length ? { matchScore: Math.round((have / j.skills.length) * 100) } : {}) }); setAdded((a) => [...a, j.id]); setAsked(''); toast.success('Added to My Applications'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(''); }
  };
  const msg = data && data.status !== 'ok' ? MESSAGES[data.status] : null;
  return (
    <div>
      <PageHeader title="Live Jobs" sub="Real openings from Adzuna. You apply on the original job site." />
      <Card className="mb-4 space-y-3 p-4">
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (f.what.trim()) go({ what: f.what.trim(), where: f.where.trim() }); }}>
          <Input aria-label="Job title or skill" className="min-w-[200px] flex-1" maxLength={80} value={f.what} onChange={(e) => setF({ ...f, what: e.target.value })} placeholder="Job title or skill" />
          <Input aria-label="City" className="w-full sm:w-56" maxLength={60} value={f.where} onChange={(e) => setF({ ...f, where: e.target.value })} placeholder="City (leave empty for all India)" />
          <Button type="submit"><Search className="h-4 w-4" />Search</Button>
        </form>
        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={level === 'entry'} onChange={(e) => go({ what, where, level: e.target.checked ? 'entry' : 'all' })} />Hide senior roles (senior titles, or 4+ years asked for)</label>
        <JobSearchLinks role={what} city={where} />
      </Card>
      {error && <ErrorState message={error} onRetry={reload} />}
      {(waiting || loading) && <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>}
      {!loading && msg && <Card><EmptyState title={msg[0]} text={msg[1]} /></Card>}
      {!loading && data?.status === 'ok' && !data.jobs.length && <Card><EmptyState title={page > 1 ? 'No jobs on this page' : 'No live jobs found'} text={level === 'entry' ? 'Try a shorter job title, leave the city empty, or show senior roles too.' : 'Try a shorter job title, or leave the city empty.'} action={data.hasMore && page < 10 ? <Button onClick={() => go({ what, where, page: page + 1 })}>Check the next page</Button> : undefined} /></Card>}
      {!loading && data?.jobs.length > 0 && <>
        <ul className="space-y-3">{data.jobs.map((j: any) => <li key={j.id}><Card className="p-4">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-[240px] flex-1 basis-96">
              <a href={j.url} target="_blank" rel="noreferrer" className="text-lg font-bold text-ink-900 hover:text-brand-700">{j.title}</a>
              <div className="text-sm font-medium text-ink-700">{j.company}</div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">{j.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{j.location}</span>}{j.postedAt && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Posted {fmtDate(j.postedAt, { day: '2-digit', month: 'short' })}</span>}{j.type && <span>{j.type}</span>}{j.salary && <span className="font-semibold text-ink-700">{salaryRange({ ...j.salary, currency: 'INR' })}</span>}</div>
              <p className="mt-2 text-sm text-ink-600">{j.snippet}</p>
              {j.skills.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-1.5">{j.skills.map((s: string) => mine.has(s.toLowerCase()) ? <Badge key={s} tone="green">✓ {s}</Badge> : <span key={s} className="chip">{s}</span>)}{user && <span className="text-xs text-ink-500">You have {j.skills.filter((s: string) => mine.has(s.toLowerCase())).length} of {j.skills.length} skills mentioned</span>}</div>}
            </div>
            <div className="flex flex-col items-end gap-2">
              <a href={j.url} target="_blank" rel="noreferrer" onClick={() => user && !tracked(j.id) && setAsked(j.id)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">View & apply<ExternalLink className="h-3.5 w-3.5" /></a>
              {tracked(j.id) ? <Link to="/applications" className="flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />In My Applications</Link> : user && asked !== j.id && <button onClick={() => setAsked(j.id)} className="link text-xs">I applied to this</button>}
              <AdzunaLabel />
            </div>
          </div>
          {asked === j.id && !tracked(j.id) && <div role="status" className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm"><span className="flex-1">Did you apply for this job? We can add it to My Applications so you can track it.</span><Button size="sm" variant="outline" onClick={() => setAsked('')}>Not yet</Button><Button size="sm" loading={busy === j.id} onClick={() => track(j)}>Yes, I applied</Button></div>}
        </Card></li>)}</ul>
        <div className="mt-4 flex items-center justify-between text-sm text-ink-500"><span>Page {page} · updated {timeAgo(data.fetchedAt)}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => go({ what, where, page: page - 1 })}>Previous</Button><Button size="sm" variant="outline" disabled={!data.hasMore || page >= 10} onClick={() => go({ what, where, page: page + 1 })}>Next</Button></div></div>
      </>}
      {!user && <p className="mt-6 text-center text-sm text-ink-500"><Link className="link" to="/login" state={{ from: `/live-jobs?${sp}` }}>Sign in</Link> to see which skills you match and to track your applications.</p>}
    </div>
  );
}
