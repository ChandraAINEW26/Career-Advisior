import { Bot, MessageSquarePlus, Paperclip, Pin, PinOff, Send, Trash2, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AiBadge, Avatar, Button, Card, EmptyState, Spinner } from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlays';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/ui';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

/** Small, safe markdown: headings, lists, quotes, bold, italics, code and links. No raw HTML. */
export function Md({ text }: { text: string }) {
  const inline = (t: string) => t.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|(?<![\w*_])[*_][^*_\s][^*_]*[*_](?![\w*_]))/g).map((p, i) => {
    if (p.startsWith('**') && p.length > 4) return <b key={i}>{p.slice(2, -2)}</b>;
    if (p.startsWith('`') && p.length > 2) return <code key={i} className="rounded bg-white/70 px-1 text-[12px]">{p.slice(1, -1)}</code>;
    const l = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (l) return <a key={i} className="link" href={l[2]} target="_blank" rel="noreferrer">{l[1]}</a>;
    if (/^[*_][^*_]+[*_]$/.test(p)) return <i key={i}>{p.slice(1, -1)}</i>;
    return <Fragment key={i}>{p}</Fragment>;
  });
  const out: React.ReactNode[] = []; let list: { ordered: boolean; start: number; items: string[] } | null = null;
  const flush = () => { if (!list) return; const items = list.items.map((l, i) => <li key={i}>{inline(l)}</li>); out.push(list.ordered ? <ol key={out.length} start={list.start} className="my-1 list-decimal space-y-0.5 pl-5">{items}</ol> : <ul key={out.length} className="my-1 list-disc space-y-0.5 pl-5">{items}</ul>); list = null; };
  text.split('\n').forEach((l) => {
    const m = l.match(/^\s*(?:[-•*]|(\d+)[.)])\s+(.*)/);
    if (m) { const ordered = !!m[1]; if (list && list.ordered !== ordered) flush(); list ??= { ordered, start: Number(m[1]) || 1, items: [] }; list.items.push(m[2]); return; }
    flush();
    const h = l.match(/^#{1,6}\s+(.*)/); const q = l.match(/^>\s?(.*)/);
    if (h) out.push(<p key={out.length} className="mb-1 mt-2 font-bold">{inline(h[1].replace(/\*\*/g, ''))}</p>);
    else if (q) out.push(<blockquote key={out.length} className="border-l-2 border-brand-300 pl-3">{inline(q[1])}</blockquote>);
    else if (l.trim() && !/^-{3,}$/.test(l.trim())) out.push(<p key={out.length} className="my-1">{inline(l)}</p>);
  });
  flush(); return <>{out}</>;
}

export default function Coach() {
  const user = useAuth((s) => s.user)!;
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(''); const dq = useDebounced(q);
  const sessions = useApi<any[]>(() => api.get('/coach/sessions', { q: dq }), [dq]);
  const prompts = useApi<string[]>(() => api.get('/coach/prompts'));
  const status = useApi<any>(() => api.get('/ai/status'));
  const [sid, setSid] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState(''); const [sending, setSending] = useState(false);
  const [atts, setAtts] = useState<any[]>([]); const [del, setDel] = useState<any>(null);
  const end = useRef<HTMLDivElement>(null); const file = useRef<HTMLInputElement>(null);
  const loadMsgs = async (id: string) => { try { setMsgs(await api.get(`/coach/sessions/${id}/messages`)); } catch (e) { toast.error(errMsg(e)); } };
  useEffect(() => { if (sid) void loadMsgs(sid); else setMsgs([]); }, [sid]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, sending]);
  const send = async (content: string) => {
    const c = content.trim(); if (!c || sending) return;
    const temp = { id: 'tmp', role: 'user', content: c, attachments: atts, createdAt: new Date().toISOString() };
    setMsgs((m) => [...m, temp]); setText(''); setSending(true);
    try { const r = await api.post('/coach/messages', { sessionId: sid || undefined, content: c, attachmentIds: atts.map((a) => a.id) }); setAtts([]); setSid(r.session.id); setMsgs((m) => [...m.filter((x) => x.id !== 'tmp'), r.userMessage, r.reply]); await sessions.refetch(); }
    catch (e) { setMsgs((m) => m.filter((x) => x.id !== 'tmp')); setText(c); toast.error(errMsg(e)); } finally { setSending(false); }
  };
  useEffect(() => { const a = sp.get('ask'); if (a) { setSp({}, { replace: true }); void send(a); }   }, []);
  const attach = async (f?: File) => { if (!f) return; try { const a = await api.upload('/coach/attachments', f); setAtts((x) => [...x, a]); if (!a.readable) toast.error(`No text could be read from ${a.name}. Try a text-based PDF, DOCX or TXT file.`); } catch (e) { toast.error(errMsg(e)); } };
  const pin = async (s: any) => { await api.patch(`/coach/sessions/${s.id}`, { pinned: !s.pinned }); await sessions.refetch(); };
  const remove = async () => { try { await api.del(`/coach/sessions/${del.id}`); if (sid === del.id) setSid(null); setDel(null); toast.success('Chat deleted'); await sessions.refetch(); } catch (e) { toast.error(errMsg(e)); } };
  const lastMeta = [...msgs].reverse().find((m) => m.meta)?.meta;
  return (
    <div className="grid h-[calc(100vh-7.5rem)] min-h-[520px] gap-4 lg:grid-cols-[280px_1fr]">
      <Card className="hidden flex-col overflow-hidden lg:flex">
        <div className="space-y-2 border-b border-[#ECE8FB] p-3"><Button className="w-full" onClick={() => { setSid(null); setMsgs([]); }}><MessageSquarePlus className="h-4 w-4" />New chat</Button><input aria-label="Search chats" className="input h-9" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <ul className="flex-1 space-y-1 overflow-y-auto p-2">{sessions.data?.map((s) => <li key={s.id} className={cn('group flex items-center rounded-lg', sid === s.id ? 'bg-brand-100' : 'hover:bg-brand-50')}><button className="min-w-0 flex-1 px-3 py-2 text-left" onClick={() => setSid(s.id)}><div className="flex items-center gap-1 truncate text-sm font-semibold">{s.pinned && <Pin className="h-3 w-3 shrink-0 text-brand-600" />}<span className="truncate">{s.title}</span></div><div className="text-[11px] text-ink-400">{timeAgo(s.updatedAt)}</div></button><button aria-label={s.pinned ? 'Unpin chat' : 'Pin chat'} onClick={() => pin(s)} className="p-1 text-ink-400 opacity-0 hover:text-brand-700 group-hover:opacity-100">{s.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}</button><button aria-label="Delete chat" onClick={() => setDel(s)} className="p-1 pr-2 text-ink-400 opacity-0 hover:text-red-600 group-hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button></li>)}
          {sessions.data && !sessions.data.length && <li className="p-4 text-center text-xs text-ink-400">No chats yet</li>}</ul>
      </Card>
      <Card className="flex min-h-0 flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#ECE8FB] px-5 py-3"><div className="flex items-center gap-2 font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-brand-gradient text-white"><Bot className="h-4 w-4" /></span>AI Career Coach</div><AiBadge meta={lastMeta || (status.data?.effectiveMode === 'live' ? { mode: 'live', label: 'Live AI' } : { mode: 'mock', label: 'Simulated AI (mock mode)', simulated: true })} /></div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite">
          {!msgs.length && <div className="mx-auto max-w-2xl py-6 text-center"><EmptyState icon={<Bot className="h-10 w-10 text-brand-600" />} title={`Hi ${user.name.split(' ')[0]}, I'm your AI Career Coach`} text="Ask about resumes, skill gaps, interview prep, job strategy or learning plans. I use your profile and resume to personalise every answer." />
            <div className="mt-2 grid gap-2 sm:grid-cols-2">{prompts.data?.map((p) => <button key={p} onClick={() => send(p)} className="rounded-xl border border-[#DDD6F7] bg-white p-3 text-left text-sm hover:border-brand-400 hover:bg-brand-50">{p}</button>)}</div></div>}
          {msgs.map((m) => <div key={m.id} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
            {m.role === 'user' ? <Avatar name={user.name} color={user.avatarColor} size={32} /> : <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-gradient text-white"><Bot className="h-4 w-4" /></span>}
            <div className={cn('max-w-[78%] rounded-2xl px-4 py-2.5 text-sm', m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-brand-50 text-ink-800')}>{m.attachments?.length > 0 && <div className="mb-1 flex flex-wrap gap-1">{m.attachments.map((a: any) => <span key={a.id} className="inline-flex items-center gap-1 rounded bg-white/20 px-2 py-0.5 text-xs"><Paperclip className="h-3 w-3" />{a.name}</span>)}</div>}{m.role === 'user' ? <p className="whitespace-pre-wrap">{m.content}</p> : <Md text={m.content} />}</div></div>)}
          {sending && <div className="flex items-center gap-2 text-sm text-ink-500"><Spinner className="h-4 w-4" />Coach is thinking…</div>}
          <div ref={end} />
        </div>
        <form className="border-t border-[#ECE8FB] p-3" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
          {atts.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{atts.map((a) => <span key={a.id} className="chip">{a.name}<button type="button" aria-label={`Remove ${a.name}`} className="ml-1" onClick={() => setAtts(atts.filter((x) => x.id !== a.id))}><X className="h-3 w-3" /></button></span>)}</div>}
          <div className="flex items-end gap-2"><input ref={file} type="file" hidden accept=".pdf,.docx,.txt,.md" onChange={(e) => { void attach(e.target.files?.[0]); e.target.value = ''; }} /><Button type="button" variant="outline" aria-label="Attach file" onClick={() => file.current?.click()}><Paperclip className="h-4 w-4" /></Button>
            <textarea aria-label="Message the AI Career Coach" rows={1} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(text); } }} placeholder="Ask anything about your career…" className="input max-h-32 min-h-[42px] flex-1 resize-none" />
            <Button type="submit" disabled={!text.trim() || sending} aria-label="Send"><Send className="h-4 w-4" /></Button></div>
        </form>
      </Card>
      <ConfirmDialog open={!!del} danger onClose={() => setDel(null)} onConfirm={remove} title="Delete chat?" confirmLabel="Delete" message={`"${del?.title}" and its messages will be deleted.`} />
    </div>
  );
}
