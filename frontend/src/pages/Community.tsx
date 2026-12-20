import { Bookmark, BookmarkCheck, Check, Heart, MessageCircle, Pencil, Plus, Search, Share2, Star, Trash2, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { StairsMentor } from '@/components/Illustrations';
import { Avatar, Badge, Button, Card, Checkbox, EmptyState, ErrorState, Field, Input, PageHeader, PageLoader, Pagination, Select, Tabs, Textarea, statusTone } from '@/components/ui/primitives';
import { ConfirmDialog, Modal } from '@/components/ui/overlays';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/ui';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

export default function Community() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') || 'feed') as 'feed' | 'mentors' | 'requests';
  const user = useAuth((s) => s.user)!;
  const [becoming, setBecoming] = useState(false);
  const sidebar = useApi<any>(() => api.get('/community/sidebar'));
  const isMentor = user.mentorStatus === 'approved';
  return (
    <div>
      <PageHeader title="Mentor Community" sub="Learn from seniors who cracked interviews, share your experience and find a mentor." actions={!isMentor ? <Button onClick={() => setBecoming(true)}><Star className="h-4 w-4" />Become a Mentor</Button> : <Badge tone="green">You are a mentor</Badge>} />
      <Tabs tabs={[{ id: 'feed', label: 'Community Feed' }, { id: 'mentors', label: 'Find a Mentor' }, { id: 'requests', label: `Mentor Requests${sidebar.data?.requestCount ? ` (${sidebar.data.requestCount})` : ''}` }]} value={tab} onChange={(t) => setSp({ tab: t })} className="mb-5" />
      {tab === 'feed' && <Feed sidebar={sidebar.data} />}{tab === 'mentors' && <Mentors />}{tab === 'requests' && <Requests onChange={() => void sidebar.refetch()} />}
      <BecomeMentor open={becoming} onClose={() => setBecoming(false)} />
    </div>
  );
}

/* ---------------- Feed ---------------- */
function Feed({ sidebar }: { sidebar: any }) {
  const user = useAuth((s) => s.user)!;
  const cats = useApi<string[]>(() => api.get('/community/categories'));
  const [f, setF] = useState({ category: '', q: '', sort: 'latest', mine: false, bookmarked: false }); const dq = useDebounced(f.q); const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [f.category, dq, f.sort, f.mine, f.bookmarked]);
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/community/posts', { category: f.category, q: dq, sort: f.sort, mine: f.mine ? 'true' : '', bookmarked: f.bookmarked ? 'true' : '', page, pageSize: 6 }), [f.category, dq, f.sort, f.mine, f.bookmarked, page]);
  const [edit, setEdit] = useState<any>(null); const [del, setDel] = useState<any>(null); const [open, setOpen] = useState<string | null>(null);
  const act = async (fn: () => Promise<unknown>) => { try { await fn(); await refetch(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center gap-2 p-3"><div className="relative min-w-[200px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-400" /><input aria-label="Search posts" className="input h-9 pl-9" placeholder="Search posts, tags…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
          <Select aria-label="Category" className="h-9 w-48" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="All categories" options={cats.data || []} /><Select aria-label="Sort" className="h-9 w-32" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} options={[{ value: 'latest', label: 'Latest' }, { value: 'popular', label: 'Popular' }]} />
          <Checkbox checked={f.mine} onChange={(v) => setF({ ...f, mine: v })} label="My posts" /><Checkbox checked={f.bookmarked} onChange={(v) => setF({ ...f, bookmarked: v })} label="Saved" /><Button size="sm" onClick={() => setEdit({})}><Plus className="h-4 w-4" />New post</Button></Card>
        {error && <ErrorState message={error} onRetry={reload} />}{loading && !data && <PageLoader />}
        {data && !data.items.length && <Card><EmptyState title="No posts found" text="Be the first to share your interview experience." action={<Button onClick={() => setEdit({})}>Create a post</Button>} /></Card>}
        {data?.items.map((p: any) => <Card key={p.id} className="p-5">
          <div className="flex items-start gap-3"><Avatar name={p.authorName} color={p.authorColor} size={40} /><div className="flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-sm">{p.authorName}</b>{p.authorIsMentor && <Badge tone="green">Mentor</Badge>}<span className="text-xs text-ink-500">{p.authorRole}{p.authorCompany ? ` · ${p.authorCompany}` : ''} · {timeAgo(p.createdAt)}</span></div><Badge tone="purple" className="mt-1">{p.category}</Badge></div>
            {p.mine && <div className="flex gap-1"><button aria-label="Edit post" onClick={() => setEdit(p)} className="rounded-lg p-1.5 text-ink-400 hover:bg-brand-50"><Pencil className="h-4 w-4" /></button><button aria-label="Delete post" onClick={() => setDel(p)} className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button></div>}</div>
          <h3 className="mt-3 text-lg font-bold">{p.title}</h3><p className={cn('mt-1 whitespace-pre-wrap text-sm text-ink-700', open !== p.id && 'line-clamp-3')}>{p.body}</p>{p.body.length > 220 && <button onClick={() => setOpen(open === p.id ? null : p.id)} className="link text-xs">{open === p.id ? 'Show less' : 'Read more'}</button>}
          <div className="mt-2 flex flex-wrap gap-1.5">{p.tags.map((t: string) => <span key={t} className="chip">#{t}</span>)}</div>
          <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-[#F0ECFB] pt-3 text-sm">
            <button aria-pressed={p.liked} onClick={() => act(() => api.post(`/community/posts/${p.id}/like`))} className={cn('flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-brand-50', p.liked && 'font-semibold text-pink-600')}><Heart className={cn('h-4 w-4', p.liked && 'fill-pink-500')} />{p.likes}</button>
            <button onClick={() => setOpen(open === 'c' + p.id ? null : 'c' + p.id)} className="flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-brand-50"><MessageCircle className="h-4 w-4" />{p.commentCount}</button>
            <button onClick={() => act(async () => { await api.post(`/community/posts/${p.id}/share`); await navigator.clipboard?.writeText(`${location.origin}/community?post=${p.id}`).catch(() => undefined); toast.success('Link copied to clipboard'); })} className="flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-brand-50"><Share2 className="h-4 w-4" />{p.shares}</button>
            <button aria-pressed={p.bookmarked} aria-label={p.bookmarked ? 'Remove bookmark' : 'Bookmark post'} onClick={() => act(() => api.post(`/community/posts/${p.id}/bookmark`))} className="ml-auto rounded-lg px-3 py-1.5 hover:bg-brand-50">{p.bookmarked ? <BookmarkCheck className="h-4 w-4 text-brand-600" /> : <Bookmark className="h-4 w-4" />}</button></div>
          {open === 'c' + p.id && <Comments postId={p.id} onChange={() => void refetch()} />}
        </Card>)}
        {data && <div className="flex justify-end"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>}
      </div>
      <aside className="space-y-4">
        <Card className="p-5 text-center"><Avatar name={user.name} color={user.avatarColor} size={56} className="mx-auto" /><div className="mt-2 font-bold">{sidebar?.profile.name || user.name}</div><div className="text-xs text-ink-500">{sidebar?.profile.headline}</div></Card>
        <Card className="p-4"><h3 className="mb-2 font-bold">Success stories</h3><ul className="space-y-2">{sidebar?.stories.map((s: any) => <li key={s.id} className="rounded-lg bg-brand-50/60 p-2 text-xs"><b>{s.authorName}</b> · {s.authorCompany}<div className="text-ink-600">{s.title}</div></li>)}</ul></Card>
        <Card className="p-4"><h3 className="mb-2 font-bold">Pending requests</h3>{sidebar?.requestCount ? <Link to="/community?tab=requests" className="link text-sm">{sidebar.requestCount} request(s) waiting →</Link> : <p className="text-xs text-ink-500">No pending requests.</p>}</Card>
      </aside>
      <PostModal post={edit} cats={cats.data || []} onClose={() => setEdit(null)} onDone={() => void refetch()} />
      <ConfirmDialog open={!!del} danger onClose={() => setDel(null)} title="Delete post?" confirmLabel="Delete" message="This post and its comments will be removed." onConfirm={async () => { await act(() => api.del(`/community/posts/${del.id}`)); setDel(null); toast.success('Post deleted'); }} />
    </div>
  );
}
function Comments({ postId, onChange }: { postId: string; onChange: () => void }) {
  const { data, refetch } = useApi<any>(() => api.get(`/community/posts/${postId}`), [postId]);
  const [t, setT] = useState(''); const [busy, setBusy] = useState(false);
  const add = async () => { if (!t.trim()) return; setBusy(true); try { await api.post(`/community/posts/${postId}/comments`, { content: t }); setT(''); await refetch(); onChange(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  return <div className="mt-3 space-y-2 border-t border-[#F0ECFB] pt-3">{data?.comments.map((c: any) => <div key={c.id} className="flex items-start gap-2 text-sm"><Avatar name={c.authorName} color={c.authorColor} size={28} /><div className="flex-1 rounded-xl bg-brand-50/60 px-3 py-1.5"><b className="text-xs">{c.authorName}</b> <span className="text-[11px] text-ink-400">{timeAgo(c.createdAt)}</span><div>{c.content}</div></div>{c.mine && <button aria-label="Delete comment" onClick={async () => { await api.del(`/community/comments/${c.id}`); await refetch(); onChange(); }} className="text-ink-400 hover:text-red-600"><X className="h-4 w-4" /></button>}</div>)}
    <div className="flex gap-2"><Input aria-label="Add a comment" placeholder="Write a comment…" value={t} maxLength={1000} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} /><Button size="sm" loading={busy} onClick={add}>Post</Button></div></div>;
}
function PostModal({ post, cats, onClose, onDone }: { post: any; cats: string[]; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ title: '', body: '', category: 'Interview Experience', tags: '' }); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (post) { setF({ title: post.title || '', body: post.body || '', category: post.category || 'Interview Experience', tags: (post.tags || []).join(', ') }); setErrs({}); } }, [post]);
  const submit = async () => {
    const e: Record<string, string> = {}; if (!f.title.trim()) e.title = 'Title is required'; if (f.body.trim().length < 20) e.body = 'Write at least 20 characters'; setErrs(e); if (Object.keys(e).length) return;
    setBusy(true); const body = { title: f.title, body: f.body, category: f.category, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 6) };
    try { if (post.id) await api.put(`/community/posts/${post.id}`, body); else await api.post('/community/posts', body); toast.success(post.id ? 'Post updated' : 'Post published'); onDone(); onClose(); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  return <Modal open={!!post} onClose={onClose} size="lg" title={post?.id ? 'Edit post' : 'Create a post'} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={submit}>{post?.id ? 'Save' : 'Publish'}</Button></>}><div className="space-y-4"><Field label="Title" required error={errs.title}><Input value={f.title} invalid={!!errs.title} maxLength={160} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field><Field label="Category"><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} options={cats} /></Field><Field label="Your experience / question" required error={errs.body}><Textarea rows={6} invalid={!!errs.body} maxLength={5000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field><Field label="Tags (comma separated, max 6)"><Input value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} /></Field></div></Modal>;
}

/* ---------------- Mentors ---------------- */
function Mentors() {
  const nav = useNavigate();
  const [f, setF] = useState({ q: '', technology: '', experience: '', availability: '', industry: '', sort: 'relevance' }); const dq = useDebounced(f.q); const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [dq, f.technology, f.experience, f.availability, f.industry, f.sort]);
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/mentors', { ...f, q: dq, page, pageSize: 9 }), [dq, f.technology, f.experience, f.availability, f.industry, f.sort, page]);
  const [target, setTarget] = useState<any>(null);
  return <div>
    <Card className="mb-4 flex flex-wrap items-center gap-2 p-3"><input aria-label="Search mentors" className="input h-9 w-56" placeholder="Search by name, company, skill" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      <Select aria-label="Technology" className="h-9 w-40" value={f.technology} onChange={(e) => setF({ ...f, technology: e.target.value })} placeholder="Technology" options={data?.facets.technologies || []} /><Select aria-label="Experience" className="h-9 w-40" value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} placeholder="Experience" options={[{ value: '0-2', label: '0–2 years' }, { value: '2-4', label: '2–4 years' }, { value: '4+', label: '4+ years' }]} /><Select aria-label="Availability" className="h-9 w-40" value={f.availability} onChange={(e) => setF({ ...f, availability: e.target.value })} placeholder="Availability" options={['Available', 'This Week', 'Busy']} /><Select aria-label="Industry" className="h-9 w-40" value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })} placeholder="Industry" options={data?.facets.industries || []} /><Select aria-label="Sort" className="h-9 w-36" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} options={[{ value: 'relevance', label: 'Relevance' }, { value: 'rating', label: 'Top rated' }, { value: 'mentees', label: 'Most mentees' }]} /></Card>
    {data?.popularTechnologies && <div className="mb-3 flex flex-wrap items-center gap-2 text-xs"><span className="font-semibold text-ink-500">Popular:</span>{data.popularTechnologies.map((t: string) => <button key={t} onClick={() => setF({ ...f, technology: t })} className="chip hover:bg-brand-100">{t}</button>)}</div>}
    {error && <ErrorState message={error} onRetry={reload} />}{loading && !data && <PageLoader />}
    {data && !data.items.length && <Card><EmptyState title="No mentors match" text="Try changing your filters." /></Card>}
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data?.items.map((m: any) => <Card key={m.id} className="flex flex-col p-5"><div className="flex items-start gap-3"><Avatar name={m.name} color={m.avatarColor} size={52} /><div className="min-w-0 flex-1"><button onClick={() => nav(`/mentors/${m.id}`)} className="truncate text-left font-bold hover:text-brand-700">{m.name}</button><div className="text-xs text-ink-500">{m.role} · {m.company}</div><div className="mt-0.5 flex items-center gap-1 text-xs"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{m.rating} ({m.reviews}) · {m.mentees} mentees</div></div><Badge tone={statusTone(m.availability)}>{m.availability}</Badge></div>
      <p className="mt-3 line-clamp-2 text-sm text-ink-600">{m.bio}</p><div className="mt-2 flex flex-wrap gap-1">{m.technologies.slice(0, 4).map((t: string) => <span key={t} className="chip">{t}</span>)}</div>
      <div className="mt-auto flex gap-2 pt-4"><Button size="sm" variant="outline" className="flex-1" onClick={() => nav(`/mentors/${m.id}`)}>View profile</Button>{m.requestStatus ? <Badge tone={statusTone(m.requestStatus)} className="self-center capitalize">{m.requestStatus}</Badge> : m.userId && m.userId === useAuth.getState().user?.id ? <Badge tone="gray" className="self-center">You</Badge> : <Button size="sm" className="flex-1" onClick={() => setTarget(m)}><UserPlus className="h-4 w-4" />Connect</Button>}</div></Card>)}</div>
    {data && <div className="mt-4 flex justify-end"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>}
    <ConnectModal mentor={target} onClose={() => setTarget(null)} onDone={() => void refetch()} />
  </div>;
}
export function ConnectModal({ mentor, onClose, onDone }: { mentor: any; onClose: () => void; onDone: () => void }) {
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (mentor) { setMsg(`Hi ${mentor.name.split(' ')[0]}, I'm preparing for ${mentor.technologies?.[0] || 'software'} roles and would love your guidance.`); setErr(''); } }, [mentor]);
  const send = async () => { if (msg.trim().length < 10) return setErr('Add a short message (10+ characters)'); setBusy(true); try { await api.post(`/mentors/${mentor.id}/connect`, { message: msg }); toast.success(`Request sent to ${mentor.name}`); onDone(); onClose(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); } };
  return <Modal open={!!mentor} onClose={onClose} title={`Connect with ${mentor?.name}`} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={send}>Send request</Button></>}><Field label="Message" error={err} required><Textarea rows={5} maxLength={500} invalid={!!err} value={msg} onChange={(e) => setMsg(e.target.value)} /></Field></Modal>;
}

/* ---------------- Requests ---------------- */
function Requests({ onChange }: { onChange: () => void }) {
  const inc = useApi<any[]>(() => api.get('/mentor-requests/incoming')); const out = useApi<any[]>(() => api.get('/mentor-requests/outgoing'));
  const respond = async (id: string, action: 'accept' | 'decline') => { try { await api.post(`/mentor-requests/${id}/respond`, { action }); toast.success(action === 'accept' ? 'Request accepted' : 'Request declined'); await inc.refetch(); onChange(); } catch (e) { toast.error(errMsg(e)); } };
  const cancel = async (id: string) => { try { await api.del(`/mentor-requests/${id}`); toast.success('Request cancelled'); await out.refetch(); } catch (e) { toast.error(errMsg(e)); } };
  return <div className="grid gap-5 lg:grid-cols-2">
    <Card className="p-5"><h3 className="mb-3 font-bold">Requests to you</h3>{inc.loading && !inc.data && <PageLoader rows={2} />}{inc.data && !inc.data.length && <p className="text-sm text-ink-500">No incoming requests. Become a mentor to receive requests from juniors.</p>}<ul className="space-y-3">{inc.data?.map((r) => <li key={r.id} className="rounded-xl border border-[#ECE8FB] p-3"><div className="flex items-center justify-between"><div><b className="text-sm">{r.requesterName}</b><div className="text-xs text-ink-500">{r.requesterHeadline} · {timeAgo(r.createdAt)}</div></div><Badge tone={statusTone(r.status)} className="capitalize">{r.status}</Badge></div><p className="mt-2 text-sm text-ink-700">{r.message}</p>{r.status === 'pending' && <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => respond(r.id, 'accept')}><Check className="h-4 w-4" />Accept</Button><Button size="sm" variant="outline" onClick={() => respond(r.id, 'decline')}>Decline</Button></div>}</li>)}</ul></Card>
    <Card className="p-5"><h3 className="mb-3 font-bold">Your requests</h3>{out.data && !out.data.length && <p className="text-sm text-ink-500">You haven't contacted any mentor yet.</p>}<ul className="space-y-3">{out.data?.map((r) => <li key={r.id} className="rounded-xl border border-[#ECE8FB] p-3"><div className="flex items-center justify-between"><div><Link to={`/mentors/${r.mentorId}`} className="text-sm font-bold hover:text-brand-700">{r.mentor?.name}</Link><div className="text-xs text-ink-500">{r.mentor?.role} · {r.mentor?.company}</div></div><Badge tone={statusTone(r.status)} className="capitalize">{r.status}</Badge></div><p className="mt-2 text-sm text-ink-700">{r.message}</p>{r.status === 'pending' && <Button size="sm" variant="ghost" className="mt-1" onClick={() => cancel(r.id)}>Cancel request</Button>}{r.status === 'accepted' && <Link to="/calendar?new=1" className="link mt-1 inline-block text-xs">Schedule a session →</Link>}</li>)}</ul></Card></div>;
}

/* ---------------- Become a mentor ---------------- */
const AREAS = ['Resume review', 'Mock interviews', 'DSA', 'System design', 'Career guidance', 'Referrals & job search'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function BecomeMentor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [f, setF] = useState<any>({ currentRole: '', company: '', yearsExperience: '', domain: 'Software', crackedInterview: false, outcome: 'Placed', willingToSupport: false, commitHours: false, areas: [], days: [], time: 'Evenings (6–9 PM)' });
  const [res, setRes] = useState<any>(null); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const tg = (k: string, v: string) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x: string) => x !== v) : [...f[k], v] });
  const submit = async () => {
    const e: Record<string, string> = {}; if (!f.currentRole.trim()) e.currentRole = 'Required'; if (!f.company.trim()) e.company = 'Required'; if (!String(f.yearsExperience).trim()) e.yearsExperience = 'Required'; setErrs(e); if (Object.keys(e).length) return;
    setBusy(true); try { const r = await api.post('/mentor/apply', { ...f, yearsExperience: String(f.yearsExperience) }); setRes(r); if (r.eligibility.eligible) { toast.success('Application approved – welcome, mentor!'); await useAuth.getState().hydrate(); } } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  const close = () => { setRes(null); onClose(); };
  return <Modal open={open} onClose={close} size="xl" title="Become a Mentor" subtitle="Help juniors crack interviews – the review is automated (simulated) based on the eligibility checks below"
    footer={res ? <Button onClick={close}>Close</Button> : <><Button variant="outline" onClick={close}>Cancel</Button><Button loading={busy} onClick={submit}>Submit application</Button></>}>
    {res ? <div className="space-y-3 text-center"><StairsMentor className="mx-auto h-36" /><h3 className="text-xl font-extrabold">{res.eligibility.eligible ? "You're approved as a mentor!" : 'Application not approved yet'}</h3><ul className="mx-auto max-w-md space-y-1 text-left text-sm">{(res.eligibility.eligible ? res.eligibility.passed : res.eligibility.reasons).map((x: string) => <li key={x} className="flex gap-2">{res.eligibility.eligible ? <Check className="h-4 w-4 shrink-0 text-emerald-600" /> : <X className="h-4 w-4 shrink-0 text-red-500" />}{x}</li>)}</ul>{!res.eligibility.eligible && <Button variant="outline" onClick={() => setRes(null)}>Edit & re-apply</Button>}</div> :
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Current role" required error={errs.currentRole}><Input value={f.currentRole} invalid={!!errs.currentRole} onChange={(e) => setF({ ...f, currentRole: e.target.value })} /></Field><Field label="Company" required error={errs.company}><Input value={f.company} invalid={!!errs.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></Field><Field label="Years of experience" required error={errs.yearsExperience}><Input value={f.yearsExperience} invalid={!!errs.yearsExperience} onChange={(e) => setF({ ...f, yearsExperience: e.target.value })} placeholder="e.g. 2" /></Field><Field label="Domain"><Select value={f.domain} onChange={(e) => setF({ ...f, domain: e.target.value })} options={['Software', 'Data', 'Design', 'DevOps', 'Product']} /></Field>
        <Field label="Interview outcome"><Select value={f.outcome} onChange={(e) => setF({ ...f, outcome: e.target.value })} options={['Placed', 'Multiple Offers', 'Internship']} /></Field><Field label="Preferred time"><Select value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} options={['Mornings (6–9 AM)', 'Afternoons (12–4 PM)', 'Evenings (6–9 PM)', 'Weekends']} /></Field>
        <div className="space-y-2 sm:col-span-2"><Checkbox checked={f.crackedInterview} onChange={(v) => setF({ ...f, crackedInterview: v })} label="I cracked an interview and joined a job using AI Career Accelerator" /><Checkbox checked={f.willingToSupport} onChange={(v) => setF({ ...f, willingToSupport: v })} label="I am willing to mentor and support juniors" /><Checkbox checked={f.commitHours} onChange={(v) => setF({ ...f, commitHours: v })} label="I can commit 1–2 hours per week" /></div>
        <div className="sm:col-span-2"><div className="label">Areas you can mentor in</div><div className="flex flex-wrap gap-2">{AREAS.map((a) => <button type="button" key={a} aria-pressed={f.areas.includes(a)} onClick={() => tg('areas', a)} className={cn('rounded-full border px-3 py-1 text-xs font-semibold', f.areas.includes(a) ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#DDD6F7]')}>{a}</button>)}</div></div>
        <div className="sm:col-span-2"><div className="label">Available days</div><div className="flex flex-wrap gap-2">{DAYS.map((a) => <button type="button" key={a} aria-pressed={f.days.includes(a)} onClick={() => tg('days', a)} className={cn('rounded-full border px-3 py-1 text-xs font-semibold', f.days.includes(a) ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#DDD6F7]')}>{a}</button>)}</div></div></div>}
  </Modal>;
}
