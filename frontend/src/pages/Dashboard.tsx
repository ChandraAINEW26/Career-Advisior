import { ArrowRight, Briefcase, CalendarCheck, CheckCircle2, Circle, Download, FileText, FileBarChart, GraduationCap, Mic, MoreVertical, Network, Search, Send, Sparkles, Users, UserCheck, Zap } from 'lucide-react';
import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Robot } from '@/components/Illustrations';
import { Badge, Button, Card, CompanyLogo, EmptyState, ErrorState, Field, PageLoader, Progress, SectionTitle, Select, StatCard, Tabs } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/overlays';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { salaryRange, timeAgo, fmtDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const COLORS = ['#6C47EA', '#10B981', '#F59E0B', '#3B82F6', '#EF4444', '#94A3B8', '#8B5CF6'];

function AssessmentModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [interests, setInterests] = useState<string[]>([]);
  const [workStyle, setWorkStyle] = useState('Collaborative team');
  const [goal, setGoal] = useState('First job at a product company');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const toggle = (i: string) => setInterests((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]));
  const submit = async () => {
    setBusy(true);
    try { setResult(await api.post('/profile/career-assessment', { interests, workStyle, goal })); onDone(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Career Assessment" subtitle="3 quick questions to personalise your career path" footer={result ? <Button onClick={onClose}>Done</Button> : <><Button variant="outline" onClick={onClose}>Later</Button><Button loading={busy} disabled={!interests.length} onClick={submit}>See my matches</Button></>}>
      {result ? (
        <div className="space-y-3"><p className="text-sm text-ink-700">Based on your interests and skills, these roles fit you best:</p>
          {result.suggestedRoles.map((r: any, i: number) => <div key={r.role} className="flex items-center gap-3 rounded-xl border border-[#ECE8FB] p-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient font-bold text-white">{i + 1}</span><div className="flex-1"><div className="font-semibold">{r.role}</div><div className="text-xs text-ink-500">Avg. {r.avgSalary}</div></div><Badge tone="green">{r.fit}% fit</Badge></div>)}</div>
      ) : (
        <div className="space-y-5">
          <div><div className="label">What do you enjoy most? (pick any)</div><div className="flex flex-wrap gap-2">{['Building', 'Data', 'Design', 'Product', 'Infrastructure', 'Quality'].map((i) => <button key={i} onClick={() => toggle(i)} aria-pressed={interests.includes(i)} className={cn('rounded-full border px-4 py-1.5 text-sm font-medium', interests.includes(i) ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#DDD6F7] hover:bg-brand-50')}>{i}</button>)}</div></div>
          <Field label="Preferred work style"><Select value={workStyle} onChange={(e) => setWorkStyle(e.target.value)} options={['Collaborative team', 'Independent / deep work', 'Customer-facing', 'Research oriented']} /></Field>
          <Field label="Primary goal"><Select value={goal} onChange={(e) => setGoal(e.target.value)} options={['First job at a product company', 'Join an IT services major', 'Work abroad', 'Higher studies', 'Start a startup']} /></Field>
        </div>
      )}
    </Modal>
  );
}

export default function Dashboard() {
  const { data, error, loading, reload, refetch } = useApi<any>(() => api.get('/dashboard'));
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('foryou');
  const [applying, setApplying] = useState<string | null>(null);
  if (loading && !data) return <PageLoader />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  const { stats, career, resume, nextActions, charts } = data;
  const action = nextActions[0];
  const jobs = (data.recommendedJobs as any[]).filter((j) => (tab === 'india' ? j.location.region === 'India' : tab === 'abroad' ? j.location.region === 'Abroad' : true));
  const quickApply = async (jobId: string) => {
    setApplying(jobId);
    try { await api.post('/applications', { jobId }); toast.success('Application submitted'); await refetch(); } catch (e) { toast.error(errMsg(e)); } finally { setApplying(null); }
  };
  const quick = [
    { label: 'Build / Update Resume', icon: FileText, to: '/resume-builder' }, { label: 'Browse Jobs', icon: Search, to: '/jobs' }, { label: 'Practice Interview', icon: Mic, to: '/mock-interview' },
    { label: 'Upskill / Certify', icon: GraduationCap, to: '/learning' }, { label: 'Find a Mentor', icon: Users, to: '/community?tab=mentors' }, { label: 'Grow Network', icon: Network, to: '/community' },
  ];
  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-100 via-brand-50 to-white p-5 shadow-card ring-1 ring-brand-100">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4"><Robot size={84} /><div><h1 className="text-2xl font-extrabold">{greeting()}, {data.user.firstName}! 👋</h1><p className="text-sm text-ink-500">You're making great progress on your career journey.</p></div></div>
          {action && <div className="flex flex-1 flex-wrap items-center justify-end gap-4 rounded-xl bg-brand-gradient px-5 py-3 text-white shadow-lg md:max-w-xl"><div className="min-w-0 flex-1"><div className="font-bold">{action.title}</div><div className="text-sm text-white/85">{action.description}</div></div><Button variant="white" onClick={() => nav(action.link.startsWith('/dashboard') ? action.link : action.link)}>{action.cta}<ArrowRight className="h-4 w-4" /></Button></div>}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Key metrics">
        <StatCard icon={<UserCheck className="h-5 w-5" />} label="Profile Completion" value={`${stats.profileCompletion}%`} onClick={() => nav('/profile')}><Progress value={stats.profileCompletion} className="mt-2" /></StatCard>
        <StatCard icon={<FileBarChart className="h-5 w-5" />} tone="bg-emerald-50 text-emerald-600" label="Resume Score" value={<>{stats.resumeScore}<span className="text-base font-semibold text-ink-400"> / 100</span></>} onClick={() => nav('/resume-builder')}><Progress value={stats.resumeScore} color="bg-emerald-500" className="mt-2" /></StatCard>
        <StatCard icon={<Send className="h-5 w-5" />} tone="bg-blue-50 text-blue-600" label="Applications (This Week)" value={<>{stats.weekly.used}<span className="text-base font-semibold text-ink-400"> / {stats.weekly.limit}</span></>} sub={stats.weekly.used >= stats.weekly.limit ? 'Daily limit reached' : `${stats.weekly.limit - stats.weekly.used} remaining`} onClick={() => nav('/applications')} />
        <StatCard icon={<Briefcase className="h-5 w-5" />} tone="bg-rose-50 text-rose-500" label="Total Applications" value={stats.totalApplications} sub={`${stats.autoApplied} auto applied · ${stats.totalApplications - stats.autoApplied} manual`} onClick={() => nav('/applications')} />
        <StatCard icon={<CalendarCheck className="h-5 w-5" />} tone="bg-violet-50 text-violet-600" label="Interviews" value={stats.interviews.scheduledApplications} sub={stats.interviews.next ? `Next: ${fmtDateTime(stats.interviews.next.start)}` : 'Upcoming / Scheduled'} onClick={() => nav('/calendar')} />
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <SectionTitle icon={<Sparkles className="h-5 w-5" />} title="Recommended Sample Jobs" sub="Practice listings matched to your profile. Real openings are in Live Jobs." action={<Link to="/jobs" className="link flex items-center gap-1 text-sm">View All<ArrowRight className="h-4 w-4" /></Link>} />
            <Tabs value={tab} onChange={setTab} tabs={[{ id: 'foryou', label: 'For You' }, { id: 'india', label: 'India' }, { id: 'abroad', label: 'Abroad' }]} className="mb-2" />
            {jobs.length === 0 ? <EmptyState title="No jobs in this view" text="Try another tab or update your job preferences." action={<Button size="sm" onClick={() => nav('/preferences')}>Edit preferences</Button>} /> : (
              <ul className="divide-y divide-[#F0ECFB]">
                {jobs.slice(0, 4).map((j) => (
                  <li key={j.id} className="flex flex-wrap items-center gap-3 py-3">
                    <CompanyLogo company={j.company} />
                    <div className="min-w-[150px] flex-1"><button onClick={() => nav(`/jobs?job=${j.id}`)} className="text-left font-bold text-ink-900 hover:text-brand-700">{j.title}</button><div className="text-xs text-ink-500">{j.company.name} · {j.location.city}, {j.location.country} · {j.workMode}</div></div>
                    <Badge tone="green">{j.matchScore}% Match</Badge>
                    <div className="hidden text-xs font-semibold text-ink-700 lg:block">{salaryRange(j.salary)}</div>
                    {j.application ? <Badge tone="green"><CheckCircle2 className="h-3 w-3" />{j.application.status}</Badge> : <Button size="sm" variant="primary" loading={applying === j.id} onClick={() => quickApply(j.id)}>Apply</Button>}
                    <Button size="sm" variant="outline" onClick={() => nav(j.application ? `/jobs?job=${j.id}` : `/resume-builder?tab=tailor&jobId=${j.id}`)}>{j.application ? 'View Details' : 'Review & Tailor'}</Button>
                  </li>))}
              </ul>)}
          </Card>
          <div className="grid gap-5 md:grid-cols-2">
            <Card className="p-5"><SectionTitle title="Quick Access" />
              <div className="grid grid-cols-3 gap-2.5">{quick.map((q) => <Link key={q.label} to={q.to} className="flex flex-col items-center gap-2 rounded-xl border border-[#ECE8FB] p-3 text-center text-xs font-semibold text-ink-700 transition hover:border-brand-300 hover:bg-brand-50"><q.icon className="h-6 w-6 text-brand-600" />{q.label}</Link>)}</div>
            </Card>
            <Card className="p-5"><SectionTitle title="Recent Activity" action={<Link to="/notifications" className="link flex items-center gap-1 text-sm">View All<ArrowRight className="h-4 w-4" /></Link>} />
              {data.recentActivities.length === 0 ? <EmptyState title="No activity yet" /> : <ul className="space-y-3">{data.recentActivities.slice(0, 5).map((a: any) => <li key={a.id}><Link to={a.link || '#'} className="flex items-start gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink-900">{a.title}</span><span className="block truncate text-xs text-ink-500">{a.subtitle}</span></span><span className="shrink-0 text-[11px] text-ink-400">{timeAgo(a.at)}</span></Link></li>)}</ul>}
            </Card>
          </div>
        </div>

        <div className="space-y-5">
          <Card className="p-5"><SectionTitle icon={<FileText className="h-5 w-5" />} title="My Updated Resume" action={<Link to="/resume-builder" className="link text-sm">Manage</Link>} />
            {resume ? <>
              <div className="flex items-center gap-3 rounded-xl bg-brand-50 p-3"><span className="flex h-12 w-10 items-center justify-center rounded bg-red-500 text-[10px] font-bold text-white">PDF</span><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{resume.fileName}</div><div className="text-xs text-ink-500">Last updated: {timeAgo(resume.updatedAt)}</div></div><button aria-label="More" className="text-ink-400"><MoreVertical className="h-4 w-4" /></button></div>
              <div className="mt-3 flex flex-wrap items-center gap-2"><Badge tone="green">ATS Score: {resume.atsScore} / 100</Badge><Badge tone="green"><CheckCircle2 className="h-3 w-3" />ATS Friendly</Badge><Button size="sm" variant="outline" className="ml-auto" onClick={() => nav('/resume-builder?tab=my&preview=1')}><Download className="h-3.5 w-3.5" />Download</Button></div></> : <EmptyState title="No resume yet" action={<Button size="sm" onClick={() => nav('/resume-builder')}>Create resume</Button>} />}
          </Card>
          <Card className="p-5"><SectionTitle title="Career Progress" action={<Link to="/learning" className="link text-sm">View Roadmap</Link>} />
            <div className="flex items-center gap-5">
              <div className="relative h-32 w-32 shrink-0"><ResponsiveContainer><PieChart><Pie data={[{ v: career.readiness }, { v: 100 - career.readiness }]} dataKey="v" innerRadius={42} outerRadius={58} startAngle={90} endAngle={-270} stroke="none"><Cell fill="#10B981" /><Cell fill="#E5E7EB" /></Pie></PieChart></ResponsiveContainer><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-extrabold">{career.readiness}%</span><span className="text-[10px] font-medium text-ink-500">Career Readiness</span></div></div>
              <ul className="space-y-2 text-sm">{career.checklist.map((c: any) => <li key={c.key} className="flex items-center gap-2">{c.done ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4 text-ink-300" />}<span className={c.done ? 'font-medium' : 'text-ink-500'}>{c.key === 'assessment' && !c.done ? <button className="underline" onClick={() => setParams({ assessment: '1' })}>{c.label}</button> : c.label}</span></li>)}</ul>
            </div>
          </Card>
          <Card className="border-brand-200 bg-brand-50/60 p-5"><div className="flex items-center gap-1 text-sm font-bold"><Zap className="h-4 w-4 text-amber-500" />Next Best Action</div>
            {action ? <div className="mt-2 flex items-center justify-between gap-3"><div><div className="text-sm font-bold">{action.title}</div><div className="text-xs text-ink-500">{action.description}</div></div><Button size="sm" onClick={() => nav(action.link)}>{action.cta}</Button></div> : <p className="mt-2 text-sm text-ink-500">You're all caught up. Keep applying!</p>}
            {nextActions.length > 1 && <ul className="mt-3 space-y-1.5 border-t border-brand-100 pt-3">{nextActions.slice(1, 4).map((a: any) => <li key={a.title}><Link to={a.link} className="flex items-center justify-between text-xs font-medium text-ink-700 hover:text-brand-700">{a.title}<ArrowRight className="h-3 w-3" /></Link></li>)}</ul>}
          </Card>
        </div>
      </div>

      <section className="grid gap-5 lg:grid-cols-3" aria-label="Insights">
        <Card className="p-5"><SectionTitle title="Applications per week" />
          <div className="h-48"><ResponsiveContainer><AreaChart data={charts.applicationTrend}><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6C47EA" stopOpacity={0.4} /><stop offset="1" stopColor="#6C47EA" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#ECE8FB" /><XAxis dataKey="week" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={24} /><Tooltip /><Area type="monotone" dataKey="applications" stroke="#6C47EA" strokeWidth={2.5} fill="url(#ag)" /></AreaChart></ResponsiveContainer></div>
        </Card>
        <Card className="p-5"><SectionTitle title="Assessment scores" sub={`Avg interview ${data.performance.avgInterview}% · code ${data.performance.avgCode}%`} />
          <div className="h-48"><ResponsiveContainer><BarChart data={charts.scoreTrend}><CartesianGrid strokeDasharray="3 3" stroke="#ECE8FB" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} width={28} /><Tooltip /><Bar dataKey="score" radius={[6, 6, 0, 0]}>{charts.scoreTrend.map((s: any, i: number) => <Cell key={i} fill={s.kind === 'Interview' ? '#6C47EA' : '#10B981'} />)}</Bar></BarChart></ResponsiveContainer></div>
          <div className="mt-1 flex gap-4 text-[11px] text-ink-500"><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-brand-600" />Interview</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Code test</span></div>
        </Card>
        <Card className="p-5"><SectionTitle title="Application status" />
          {charts.byStatus.length === 0 ? <EmptyState title="No applications yet" /> : <div className="flex items-center gap-3"><div className="h-40 w-40"><ResponsiveContainer><PieChart><Pie data={charts.byStatus} dataKey="count" nameKey="status" innerRadius={34} outerRadius={64} paddingAngle={2}>{charts.byStatus.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div><ul className="space-y-1 text-xs">{charts.byStatus.map((s: any, i: number) => <li key={s.status} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{s.status} <b>{s.count}</b></li>)}</ul></div>}
        </Card>
      </section>
      <AssessmentModal open={params.get('assessment') === '1'} onClose={() => setParams({})} onDone={() => void reload()} />
    </div>
  );
}
