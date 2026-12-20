import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Card, Checkbox, ErrorState, Field, Input, PageHeader, PageLoader, SectionTitle, Select, Switch } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { inr } from '@/utils/format';

const LOCS = ['Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Mumbai', 'Delhi NCR', 'Noida', 'Remote', 'London', 'Berlin', 'Toronto', 'Singapore'];
const ROLES = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Data Scientist', 'DevOps Engineer', 'UI/UX Designer', 'Product Manager', 'QA Engineer', 'Mobile Developer'];
function Multi({ label, options, value, onChange }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return <Field label={label}><div className="flex flex-wrap gap-2">{options.map((o) => { const on = value.includes(o); return <button type="button" key={o} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#DDD6F7] bg-white text-ink-700 hover:bg-brand-50'}`}>{o}</button>; })}</div></Field>;
}
export default function Preferences() {
  const { data, error, loading, reload } = useApi<any>(() => api.get('/preferences'));
  const [p, setP] = useState<any>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { if (data) setP(data); }, [data]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !p) return <PageLoader />;
  const save = async () => {
    setErr('');
    if (!p.roles.length) return setErr('Select at least one preferred role.');
    if (Number(p.salaryMax) < Number(p.salaryMin)) return setErr('Maximum salary must be higher than minimum salary.');
    setBusy(true);
    try { await api.put('/preferences', { locations: p.locations, roles: p.roles, salaryMin: Number(p.salaryMin), salaryMax: Number(p.salaryMax), jobTypes: p.jobTypes, workModes: p.workModes, experienceLevel: p.experienceLevel, industries: p.industries, openToAbroad: p.openToAbroad, autoApply: p.autoApply }); toast.success('Job preferences saved'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <div className="max-w-4xl">
      <PageHeader title="Job Preferences" sub="These preferences drive your recommended jobs, match scores and Auto Apply." actions={<Button loading={busy} onClick={save}>Save preferences</Button>} />
      {err && <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{err}</div>}
      <div className="space-y-5">
        <Card className="space-y-4 p-5"><SectionTitle title="What are you looking for?" />
          <Multi label="Preferred roles" options={ROLES} value={p.roles} onChange={(v) => setP({ ...p, roles: v })} />
          <Multi label="Preferred locations" options={LOCS} value={p.locations} onChange={(v) => setP({ ...p, locations: v })} />
          <Multi label="Job type" options={['Full-time', 'Internship', 'Contract']} value={p.jobTypes} onChange={(v) => setP({ ...p, jobTypes: v })} />
          <Multi label="Work mode" options={['On-site', 'Hybrid', 'Remote']} value={p.workModes} onChange={(v) => setP({ ...p, workModes: v })} />
          <Multi label="Industries" options={['Software', 'FinTech', 'HealthTech', 'E-commerce', 'EdTech', 'Cloud', 'AI/ML', 'Consulting']} value={p.industries} onChange={(v) => setP({ ...p, industries: v })} />
          <div className="grid gap-4 sm:grid-cols-3"><Field label={`Minimum salary (${inr(p.salaryMin)})`}><Input type="number" min={0} step={100000} value={p.salaryMin} onChange={(e) => setP({ ...p, salaryMin: e.target.value })} /></Field><Field label={`Maximum salary (${inr(p.salaryMax)})`}><Input type="number" min={0} step={100000} value={p.salaryMax} onChange={(e) => setP({ ...p, salaryMax: e.target.value })} /></Field><Field label="Experience level"><Select value={p.experienceLevel} onChange={(e) => setP({ ...p, experienceLevel: e.target.value })} options={['Fresher', 'Intern', '1–3 years']} /></Field></div>
          <Checkbox checked={p.openToAbroad} onChange={(v) => setP({ ...p, openToAbroad: v })} label="I'm open to opportunities abroad" />
        </Card>
        <Card className="space-y-4 p-5"><SectionTitle title="Auto Apply" sub="Simulated – applications are recorded inside the platform only." />
          <div className="flex items-center justify-between rounded-xl border border-[#ECE8FB] p-3 text-sm"><span>Enable Auto Apply for matching jobs</span><Switch label="Enable auto apply" checked={!!p.autoApply.enabled} onChange={(v) => setP({ ...p, autoApply: { ...p.autoApply, enabled: v } })} /></div>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Weekly application limit"><Input type="number" min={1} max={100} value={p.autoApply.weeklyLimit} onChange={(e) => setP({ ...p, autoApply: { ...p.autoApply, weeklyLimit: Number(e.target.value) } })} /></Field><Field label="Minimum match score (%)"><Input type="number" min={50} max={100} value={p.autoApply.minMatchScore} onChange={(e) => setP({ ...p, autoApply: { ...p.autoApply, minMatchScore: Number(e.target.value) } })} /></Field></div>
        </Card>
      </div>
    </div>
  );
}
