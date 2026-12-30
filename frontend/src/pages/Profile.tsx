import { Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ImportProfile from '@/features/profile/ImportProfile';
import { Avatar, Button, Card, ErrorState, Field, Input, PageHeader, PageLoader, Progress, SectionTitle, Select, Tabs, Textarea } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/ui';

const uid = () => Math.random().toString(36).slice(2, 8);
export default function Profile() {
  const { data, error, loading, reload } = useApi<any>(() => api.get('/profile'));
  const user = useAuth((s) => s.user);
  const [p, setP] = useState<any>(null);
  const [tab, setTab] = useState('basic');
  const [sp, setSp] = useSearchParams(); const importing = sp.get('import') === '1';
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [newSkill, setNewSkill] = useState({ name: '', level: 3 });
  useEffect(() => { if (data) setP(data); }, [data]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !p) return <PageLoader />;
  const set = (k: string, v: unknown) => setP({ ...p, [k]: v });
  const upd = (k: string, i: number, patch: object) => set(k, p[k].map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)));
  const del = (k: string, i: number) => set(k, p[k].filter((_: any, j: number) => j !== i));
  const validate = () => {
    const e: Record<string, string> = {};
    if (!p.fullName?.trim()) e.fullName = 'Full name is required';
    if (p.cgpa !== '' && (Number(p.cgpa) < 0 || Number(p.cgpa) > 10)) e.cgpa = 'CGPA must be between 0 and 10';
    if (Number(p.age) < 14 || Number(p.age) > 70) e.age = 'Enter a valid age';
    setErrs(e); return !Object.keys(e).length;
  };
  const save = async () => {
    if (!validate()) { setTab('basic'); return toast.error('Please fix the highlighted fields'); }
    setBusy(true);
    try { const r = await api.put('/profile', { fullName: p.fullName, headline: p.headline, degree: p.degree, branch: p.branch, college: p.college, graduationYear: Number(p.graduationYear), cgpa: Number(p.cgpa), age: Number(p.age), location: p.location, phone: p.phone, linkedin: p.linkedin, github: p.github, portfolio: p.portfolio, about: p.about, experienceLevel: p.experienceLevel, targetRole: p.targetRole, skills: p.skills, education: p.education, projects: p.projects, internships: p.internships, certifications: p.certifications, languages: p.languages }); setP(r); toast.success('Profile updated'); await useAuth.getState().hydrate(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const tx = (k: string, label: string, props: any = {}) => <Field label={label} error={errs[k]}><Input value={p[k] ?? ''} invalid={!!errs[k]} onChange={(e) => set(k, e.target.value)} {...props} /></Field>;
  return (
    <div>
      <PageHeader title="My Profile" sub="Keep your profile complete – it powers job matching, resumes and mentor visibility." actions={<div className="flex gap-2"><Button variant="outline" onClick={() => setSp({ import: '1' })}><Upload className="h-4 w-4" />Import from LinkedIn / Naukri</Button><Button loading={busy} onClick={save}>Save profile</Button></div>} />
      <ImportProfile profile={p} open={importing} onClose={() => setSp({})} onSaved={(patch) => setP((x: any) => ({ ...x, ...patch }))} />
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Card className="h-fit p-5 text-center"><Avatar name={p.fullName} color={user?.avatarColor} size={80} className="mx-auto" /><h2 className="mt-3 text-lg font-bold">{p.fullName}</h2><p className="text-sm text-ink-500">{p.headline}</p><p className="mt-1 text-xs text-ink-400">{p.location} · {p.email}</p>
          <div className="mt-4 text-left"><div className="mb-1 flex justify-between text-xs font-semibold"><span>Profile completion</span><span>{p.profileCompletion}%</span></div><Progress value={p.profileCompletion} /></div>
          {!p.careerAssessmentDone && <Link to="/dashboard?assessment=1"><Button variant="soft" size="sm" className="mt-4 w-full">Take Career Assessment (+15%)</Button></Link>}
          <div className="mt-4 space-y-2 text-left">{Object.entries(p.careerReadiness || {}).map(([k, v]: any) => <div key={k}><div className="flex justify-between text-[11px] text-ink-500"><span>{k}</span><span>{v}%</span></div><Progress value={v} className="h-1.5" /></div>)}</div>
        </Card>
        <div>
          <Tabs tabs={[{ id: 'basic', label: 'Basic info' }, { id: 'skills', label: `Skills (${p.skills.length})` }, { id: 'education', label: 'Education' }, { id: 'projects', label: 'Projects & Internships' }, { id: 'certs', label: 'Certifications & Languages' }]} value={tab} onChange={setTab} className="mb-4" />
          {tab === 'basic' && <Card className="grid gap-4 p-5 sm:grid-cols-2">{tx('fullName', 'Full name')}{tx('headline', 'Headline')}{tx('degree', 'Degree')}{tx('branch', 'Branch')}{tx('college', 'College')}{tx('graduationYear', 'Graduation year', { type: 'number' })}{tx('cgpa', 'CGPA', { type: 'number', step: '0.1' })}{tx('age', 'Age', { type: 'number' })}{tx('location', 'Location')}{tx('phone', 'Phone')}{tx('linkedin', 'LinkedIn')}{tx('github', 'GitHub')}{tx('portfolio', 'Portfolio')}
            <Field label="Target role"><Select value={p.targetRole} onChange={(e) => set('targetRole', e.target.value)} options={['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Data Scientist', 'DevOps Engineer', 'UI/UX Designer', 'Product Manager', 'QA Engineer', 'Mobile Developer']} /></Field>
            <div className="sm:col-span-2"><Field label="About me"><Textarea rows={4} value={p.about} onChange={(e) => set('about', e.target.value)} maxLength={1000} /></Field></div></Card>}
          {tab === 'skills' && <Card className="p-5"><SectionTitle title="Skills & proficiency" sub="Level 1 (beginner) to 5 (expert)" />
            <ul className="mb-4 grid gap-2 sm:grid-cols-2">{p.skills.map((s: any, i: number) => <li key={s.name + i} className="flex items-center gap-2 rounded-lg border border-[#ECE8FB] p-2 text-sm"><span className="flex-1 font-medium">{s.name}</span><Select aria-label={`${s.name} level`} className="h-8 w-16" value={String(s.level)} onChange={(e) => upd('skills', i, { level: Number(e.target.value) })} options={['1', '2', '3', '4', '5']} /><button aria-label={`Remove ${s.name}`} onClick={() => del('skills', i)} className="text-ink-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button></li>)}</ul>
            <div className="flex gap-2"><Input aria-label="New skill" placeholder="Add a skill, e.g. Kubernetes" value={newSkill.name} onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })} /><Select aria-label="Level" className="w-20" value={String(newSkill.level)} onChange={(e) => setNewSkill({ ...newSkill, level: Number(e.target.value) })} options={['1', '2', '3', '4', '5']} /><Button variant="outline" onClick={() => { const n = newSkill.name.trim(); if (!n) return; if (p.skills.some((s: any) => s.name.toLowerCase() === n.toLowerCase())) return toast.error('Skill already added'); set('skills', [...p.skills, { name: n, level: newSkill.level }]); setNewSkill({ name: '', level: 3 }); }}><Plus className="h-4 w-4" />Add</Button></div></Card>}
          {tab === 'education' && <ListEditor title="Education" items={p.education} blank={{ id: uid(), degree: '', institution: '', startYear: 2022, endYear: 2026, grade: '' }} onAdd={(x) => set('education', [...p.education, x])} onDel={(i) => del('education', i)} fields={[['degree', 'Degree'], ['institution', 'Institution'], ['startYear', 'Start year'], ['endYear', 'End year'], ['grade', 'Grade']]} onChange={(i, k, v) => upd('education', i, { [k]: v })} />}
          {tab === 'projects' && <div className="space-y-5"><ListEditor title="Projects" items={p.projects} blank={{ id: uid(), name: '', description: '', tech: [], link: '' }} onAdd={(x) => set('projects', [...p.projects, x])} onDel={(i) => del('projects', i)} fields={[['name', 'Name'], ['link', 'Link'], ['description', 'Description', true]]} onChange={(i, k, v) => upd('projects', i, { [k]: v })} />
            <ListEditor title="Internships" items={p.internships} blank={{ id: uid(), role: '', company: '', startDate: '', endDate: '', description: '' }} onAdd={(x) => set('internships', [...p.internships, x])} onDel={(i) => del('internships', i)} fields={[['role', 'Role'], ['company', 'Company'], ['startDate', 'Start'], ['endDate', 'End'], ['description', 'Description', true]]} onChange={(i, k, v) => upd('internships', i, { [k]: v })} /></div>}
          {tab === 'certs' && <div className="space-y-5"><ListEditor title="Certifications" items={p.certifications} blank={{ id: uid(), name: '', issuer: '', year: 2026 }} onAdd={(x) => set('certifications', [...p.certifications, x])} onDel={(i) => del('certifications', i)} fields={[['name', 'Name'], ['issuer', 'Issuer'], ['year', 'Year']]} onChange={(i, k, v) => upd('certifications', i, { [k]: v })} />
            <ListEditor title="Languages" items={p.languages} blank={{ name: '', level: 'Professional' }} onAdd={(x) => set('languages', [...p.languages, x])} onDel={(i) => del('languages', i)} fields={[['name', 'Language'], ['level', 'Proficiency']]} onChange={(i, k, v) => upd('languages', i, { [k]: v })} /></div>}
        </div>
      </div>
    </div>
  );
}
function ListEditor({ title, items, blank, fields, onAdd, onDel, onChange }: { title: string; items: any[]; blank: any; fields: [string, string, boolean?][]; onAdd: (x: any) => void; onDel: (i: number) => void; onChange: (i: number, k: string, v: string) => void }) {
  return <Card className="p-5"><SectionTitle title={title} action={<Button size="sm" variant="outline" onClick={() => onAdd(blank)}><Plus className="h-4 w-4" />Add</Button>} />
    {!items.length && <p className="text-sm text-ink-500">Nothing added yet.</p>}
    <ul className="space-y-3">{items.map((it, i) => <li key={it.id || i} className="relative grid gap-3 rounded-xl border border-[#ECE8FB] p-3 sm:grid-cols-2"><button aria-label={`Remove ${title} entry ${i + 1}`} onClick={() => onDel(i)} className="absolute right-2 top-2 text-ink-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
      {fields.map(([k, label, wide]) => <div key={k} className={wide ? 'sm:col-span-2' : ''}><Field label={label}>{wide ? <Textarea rows={2} value={it[k] ?? ''} onChange={(e) => onChange(i, k, e.target.value)} /> : <Input value={it[k] ?? ''} onChange={(e) => onChange(i, k, e.target.value)} />}</Field></div>)}</li>)}</ul></Card>;
}
