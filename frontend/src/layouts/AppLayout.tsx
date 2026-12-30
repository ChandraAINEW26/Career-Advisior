import { Bell, BookOpen, Bot, Bookmark, Briefcase, CalendarDays, ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, FileText, HelpCircle, LayoutDashboard, LogOut, Menu, Mic, Plus, Search, Settings, Sparkles, UserCircle, Users, X, Calendar, GraduationCap, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '@/components/Illustrations';
import { Avatar, Spinner } from '@/components/ui/primitives';
import { Dropdown, MenuItem, ToastHost } from '@/components/ui/overlays';
import { useDebounced } from '@/hooks/useApi';
import { api } from '@/services/api';
import { useAuth } from '@/store/auth';
import { useUi } from '@/store/ui';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/jobs', label: 'Jobs', icon: Briefcase, children: [{ to: '/live-jobs', label: 'Live Jobs' }, { to: '/jobs', label: 'Discover Jobs' }, { to: '/jobs?tab=auto', label: 'Auto Applied' }, { to: '/preferences', label: 'Job Preferences' }] },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { label: 'AI Career Tools', icon: Sparkles, children: [{ to: '/resume-builder', label: 'Resume Builder', icon: FileText }, { to: '/career-coach', label: 'AI Career Coach', icon: Bot }, { to: '/mock-interview', label: 'AI Mock Interview', icon: Mic }, { to: '/interview-prep', label: 'AI Interview Preparation', icon: BookOpen }, { to: '/learning', label: 'Learning & Upskilling', icon: GraduationCap }] },
  { to: '/applications', label: 'My Applications', icon: Briefcase },
  { to: '/community', label: 'Find a Mentor', icon: Users },
  { to: '/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
  { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
  { to: '/settings', label: 'Settings', icon: Settings },
] as any[];

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { unread } = useUi();
  const loc = useLocation();
  const [open, setOpen] = useState<Record<string, boolean>>({ 'AI Career Tools': true });
  const toggle = useUi((s) => s.toggleSidebar);
  const isActive = (to: string) => loc.pathname === to.split('?')[0] || (to !== '/' && loc.pathname.startsWith(to.split('?')[0] + '/'));
  return (
    <nav aria-label="Primary" className="flex h-full flex-col bg-white">
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {NAV.map((item) => {
          const Icon = item.icon;
          const childActive = item.children?.some((c: any) => isActive(c.to));
          const expanded = open[item.label] ?? childActive;
          if (item.children) {
            return (
              <li key={item.label}>
                <button onClick={() => setOpen((o) => ({ ...o, [item.label]: !expanded }))} aria-expanded={!!expanded} title={collapsed ? item.label : undefined} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition', childActive ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-brand-50')}>
                  <Icon className="h-[18px] w-[18px] shrink-0" />{!collapsed && <><span className="flex-1 text-left">{item.label}</span>{expanded ? <ChevronDown className="h-4 w-4 text-ink-400" /> : <ChevronRight className="h-4 w-4 text-ink-400" />}</>}
                </button>
                {expanded && !collapsed && (
                  <ul className="ml-4 mt-0.5 space-y-0.5 border-l border-[#ECE8FB] pl-2">
                    {item.children.map((c: any) => (
                      <li key={c.to}><NavLink to={c.to} end onClick={onNavigate} className={() => cn('flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition', loc.pathname + loc.search === c.to || (loc.pathname === c.to.split('?')[0] && !c.to.includes('?') && !loc.search) ? 'bg-brand-100 text-brand-700' : 'text-ink-700 hover:bg-brand-50')}>{c.icon && <c.icon className="h-4 w-4" />}{c.label}</NavLink></li>
                    ))}
                  </ul>
                )}
              </li>
            );
          }
          return (
            <li key={item.to}>
              <NavLink to={item.to} onClick={onNavigate} title={collapsed ? item.label : undefined} className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition', isActive(item.to) ? 'bg-brand-100 text-brand-700' : 'text-ink-700 hover:bg-brand-50')}>
                <span className="relative"><Icon className="h-[18px] w-[18px] shrink-0" />{item.badge && unread > 0 && collapsed && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500" />}</span>
                {!collapsed && <span className="flex-1">{item.label}</span>}
                {!collapsed && item.badge && unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{unread}</span>}
              </NavLink>
            </li>
          );
        })}
      </ul>
      <button onClick={toggle} className="hidden items-center gap-3 border-t border-[#ECE8FB] px-5 py-3.5 text-sm font-semibold text-ink-700 hover:bg-brand-50 lg:flex" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
        {collapsed ? <ChevronsRight className="h-[18px] w-[18px]" /> : <><ChevronsLeft className="h-[18px] w-[18px]" />Collapse Menu</>}
      </button>
    </nav>
  );
}

function GlobalSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [res, setRes] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const dq = useDebounced(q, 250);
  const nav = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (dq.trim().length < 2) { setRes(null); return; }
    let live = true; setBusy(true);
    api.get('/search', { q: dq }).then((r) => live && setRes(r)).catch(() => live && setRes(null)).finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [dq]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); setOpen(true); } if (e.key === 'Escape') setOpen(false); };
    const d = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', k); document.addEventListener('mousedown', d);
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('mousedown', d); };
  }, []);
  return (
    <div ref={ref} className="relative w-full max-w-xl">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (e.key === 'Enter' && q.trim()) { nav(`/jobs?q=${encodeURIComponent(q.trim())}`); setOpen(false); } }} aria-label="Global search" placeholder="Search jobs, skills, companies, mentors, or ask AI…" className="h-10 w-full rounded-lg border-0 bg-white pl-9 pr-14 text-sm text-ink-900 shadow-sm placeholder:text-ink-400 focus:ring-2 focus:ring-white/60" />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-[#DDD6F7] bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-ink-500 sm:block">⌘ K</kbd>
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-12 z-50 max-h-[70vh] animate-pop overflow-y-auto rounded-xl border border-[#ECE8FB] bg-white p-2 text-ink-900 shadow-pop">
          {busy && <div className="flex items-center gap-2 p-3 text-sm text-ink-500"><Spinner className="h-4 w-4" />Searching…</div>}
          {!busy && res && res.groups.length === 0 && <div className="p-3 text-sm text-ink-500">No results for “{q}”.</div>}
          {res?.groups.map((g: any) => (
            <div key={g.type} className="mb-1"><div className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-ink-400">{g.type}</div>
              {g.items.map((it: any) => <button key={it.id} onClick={() => { nav(it.link); setOpen(false); setQ(''); }} className="flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-brand-50"><span className="text-sm font-semibold">{it.title}</span><span className="text-xs text-ink-500">{it.subtitle}</span></button>)}
            </div>
          ))}
          <button onClick={() => { nav(`/career-coach?ask=${encodeURIComponent(q)}`); setOpen(false); }} className="mt-1 flex w-full items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-left text-sm font-semibold text-brand-700"><Sparkles className="h-4 w-4" />Ask AI Career Coach: “{q}”</button>
        </div>
      )}
    </div>
  );
}

function NotificationBell() {
  const { unread, setUnread } = useUi();
  const [items, setItems] = useState<any[]>([]);
  const nav = useNavigate();
  const load = () => api.get('/notifications', { pageSize: 6 }).then((r) => { setItems(r.items); setUnread(r.unreadCount); }).catch(() => {});
  return (
    <Dropdown panelClassName="w-80" trigger={({ toggle, open }) => (
      <button aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open} onClick={() => { toggle(); if (!open) void load(); }} className="relative rounded-lg p-2 text-white hover:bg-white/15"><Bell className="h-5 w-5" />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold">{unread}</span>}</button>
    )}>
      {(close) => (
        <div className="max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between px-3 py-2"><span className="text-sm font-bold">Notifications</span><button onClick={async () => { await api.post('/notifications/read-all'); setUnread(0); setItems(items.map((i) => ({ ...i, read: true }))); }} className="text-xs font-semibold text-brand-600">Mark all read</button></div>
          {items.length === 0 && <p className="px-3 py-6 text-center text-sm text-ink-500">You're all caught up 🎉</p>}
          {items.map((n) => <button key={n.id} role="menuitem" onClick={async () => { await api.patch(`/notifications/${n.id}`, { read: true }); close(); nav(n.link || '/notifications'); void load(); }} className={cn('flex w-full gap-2 rounded-lg px-3 py-2 text-left hover:bg-brand-50', !n.read && 'bg-brand-50/60')}><span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-600')} /><span><span className="block text-sm font-semibold">{n.title}</span><span className="block text-xs text-ink-500">{n.message}</span><span className="text-[10px] text-ink-400">{timeAgo(n.createdAt)}</span></span></button>)}
          <button onClick={() => { close(); nav('/notifications'); }} className="mt-1 w-full rounded-lg py-2 text-center text-sm font-semibold text-brand-600 hover:bg-brand-50">View all</button>
        </div>
      )}
    </Dropdown>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { sidebarCollapsed, mobileNav, setMobileNav, setUnread } = useUi();
  const nav = useNavigate();
  const loc = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => { setMobileNav(false); main.current?.scrollTo({ top: 0 }); }, [loc.pathname]);
  useEffect(() => {
    const poll = () => api.get('/notifications/unread-count').then((r) => setUnread(r.count)).catch(() => {});
    void poll(); const t = setInterval(poll, 30000); return () => clearInterval(t);
  }, []);
  const quick = useMemo(() => [
    { label: 'Build / Update Resume', icon: <FileText className="h-4 w-4" />, to: '/resume-builder' }, { label: 'Browse Jobs', icon: <Briefcase className="h-4 w-4" />, to: '/jobs' },
    { label: 'Practice Interview', icon: <Mic className="h-4 w-4" />, to: '/mock-interview' }, { label: 'Take a Code Test', icon: <Calendar className="h-4 w-4" />, to: '/mock-interview?tab=code' },
    { label: 'Schedule Meeting', icon: <CalendarDays className="h-4 w-4" />, to: '/calendar?new=1' }, { label: 'Find a Mentor', icon: <Users className="h-4 w-4" />, to: '/community?tab=mentors' },
  ], []);
  if (!user) return null;
  return (
    <div className="flex h-full flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <header className="no-print z-40 flex h-16 shrink-0 items-center gap-2 bg-brand-gradient px-3 text-white shadow-md sm:gap-3 sm:px-4">
        <button aria-label="Toggle navigation" className="rounded-lg p-2 hover:bg-white/15 lg:hidden" onClick={() => setMobileNav(!mobileNav)}><Menu className="h-5 w-5" /></button>
        <button aria-label="Collapse or expand sidebar" className="hidden rounded-lg p-2 hover:bg-white/15 lg:block" onClick={() => useUi.getState().toggleSidebar()}><Menu className="h-5 w-5" /></button>
        <Link to="/dashboard" className="flex items-center gap-2 pr-2"><BrandMark /><span className="hidden whitespace-nowrap text-[15px] font-bold tracking-tight md:block">AI Career Accelerator</span></Link>
        <div className="flex flex-1 justify-center"><GlobalSearch /></div>
        <Dropdown trigger={({ toggle, open }) => <button aria-expanded={open} onClick={toggle} className="hidden items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-ink-900 shadow-sm hover:bg-brand-50 md:flex"><Plus className="h-4 w-4" />Quick Actions<ChevronDown className="h-4 w-4" /></button>}>
          {(close) => quick.map((q) => <MenuItem key={q.label} icon={q.icon} onClick={() => { close(); nav(q.to); }}>{q.label}</MenuItem>)}
        </Dropdown>
        <button aria-label="Ask AI Career Coach" title="AI Career Coach" onClick={() => nav('/career-coach')} className="hidden items-center gap-1 rounded-lg border border-white/50 px-2.5 py-2 text-sm font-bold hover:bg-white/15 sm:flex">AI<Sparkles className="h-4 w-4" /></button>
        <NotificationBell />
        <button aria-label="Help" title="Help" onClick={() => nav('/career-coach?ask=How%20do%20I%20use%20AI%20Career%20Accelerator%3F')} className="hidden rounded-lg p-2 hover:bg-white/15 sm:block"><HelpCircle className="h-5 w-5" /></button>
        <Dropdown trigger={({ toggle, open }) => (
          <button aria-expanded={open} aria-label="Profile menu" onClick={toggle} className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-white/15">
            <Avatar name={user.name} color={user.avatarColor} size={34} className="ring-2 ring-white/60" />
            <span className="hidden text-left leading-tight lg:block"><span className="block text-sm font-semibold">{user.name}</span><span className="block text-[11px] text-white/80">Student · B.Tech (CSE)</span></span>
            <ChevronDown className="hidden h-4 w-4 lg:block" />
          </button>)}>
          {(close) => <>
            <MenuItem icon={<UserCircle className="h-4 w-4" />} onClick={() => { close(); nav('/profile'); }}>My Profile</MenuItem>
            <MenuItem icon={<SlidersHorizontal className="h-4 w-4" />} onClick={() => { close(); nav('/preferences'); }}>Job Preferences</MenuItem>
            <MenuItem icon={<Settings className="h-4 w-4" />} onClick={() => { close(); nav('/settings'); }}>Settings</MenuItem>
            <div className="my-1 h-px bg-[#ECE8FB]" />
            <MenuItem danger icon={<LogOut className="h-4 w-4" />} onClick={async () => { close(); await logout(); nav('/login'); }}>Sign out</MenuItem>
          </>}
        </Dropdown>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className={cn('no-print hidden shrink-0 border-r border-[#ECE8FB] transition-[width] duration-200 lg:block', sidebarCollapsed ? 'w-[68px]' : 'w-64')}><Sidebar collapsed={sidebarCollapsed} /></aside>
        {mobileNav && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-ink-900/50" onClick={() => setMobileNav(false)} /><div className="relative h-full w-72 animate-pop shadow-pop"><button aria-label="Close menu" onClick={() => setMobileNav(false)} className="absolute right-2 top-2 z-10 rounded-lg p-1.5 text-ink-500 hover:bg-brand-50"><X className="h-5 w-5" /></button><Sidebar collapsed={false} onNavigate={() => setMobileNav(false)} /></div></div>}
        <main id="main" ref={main} tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-[1500px] p-4 sm:p-6"><Outlet /></div></main>
      </div>
      <ToastHost />
    </div>
  );
}
