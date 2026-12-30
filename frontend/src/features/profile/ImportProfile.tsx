import { Upload } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '@/components/ui/overlays';
import { AiBadge, Button } from '@/components/ui/primitives';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';

const LISTS = { skills: 'Skills', internships: 'Work experience', education: 'Education', projects: 'Projects', certifications: 'Certifications', languages: 'Languages' } as const;
type ListKey = keyof typeof LISTS;
const LABELS: Record<string, string> = { headline: 'Headline', phone: 'Phone', location: 'Location', linkedin: 'LinkedIn', github: 'GitHub', portfolio: 'Portfolio', about: 'About me' };
const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9+#]/g, '');
const keyOf: Record<ListKey, (x: any) => string> = { skills: (x) => norm(x.name), internships: (x) => norm(x.role) + norm(x.company), education: (x) => norm(x.institution) + norm(x.degree), projects: (x) => norm(x.name), certifications: (x) => norm(x.name), languages: (x) => norm(x.name) };
const describe: Record<ListKey, (x: any) => string> = { skills: (x) => x.name, internships: (x) => [x.role, x.company].filter(Boolean).join(' at '), education: (x) => [x.degree, x.institution].filter(Boolean).join(', '), projects: (x) => x.name, certifications: (x) => x.name, languages: (x) => x.name };
/** Entries from the file that the profile does not already have. */
export const newEntries = (k: ListKey, current: any[], found: any[]) => { const have = new Set((current || []).map(keyOf[k])); return (found || []).filter((x) => { const id = keyOf[k](x); if (!id || have.has(id)) return false; have.add(id); return true; }); };

export default function ImportProfile({ profile, open, onClose, onSaved }: { profile: any; open: boolean; onClose: () => void; onSaved: (patch: Record<string, unknown>) => void }) {
  const [res, setRes] = useState<any>(null); const [busy, setBusy] = useState(false); const [saving, setSaving] = useState(false);
  const [pick, setPick] = useState<Record<string, boolean>>({}); const [resume, setResume] = useState(true);
  const close = () => { setRes(null); onClose(); };
  const read = async (f?: File) => {
    if (!f) return; setBusy(true);
    try {
      const r = await api.upload('/profile/import', f);
      const lists = Object.fromEntries((Object.keys(LISTS) as ListKey[]).map((k) => [k, newEntries(k, profile[k], r.profile[k])]));
      const basics = Object.entries(r.profile.basics).filter(([k, v]) => String(profile[k] || '').trim() !== v) as [string, string][];
      // Never overwrite something the student already wrote unless they tick it.
      setPick({ ...Object.fromEntries(Object.keys(LISTS).map((k) => [k, true])), ...Object.fromEntries(basics.map(([k]) => [k, !profile[k]])) });
      setRes({ ...r, lists, basics, name: f.name });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const save = async () => {
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {};
      for (const [k, v] of res.basics) if (pick[k]) patch[k] = v;
      for (const k of Object.keys(LISTS) as ListKey[]) if (pick[k] && res.lists[k].length) patch[k] = [...(profile[k] || []), ...res.lists[k]];
      if (Object.keys(patch).length) await api.put('/profile', patch);
      if (resume) await api.post('/resumes', { title: `${res.source === 'LinkedIn' ? 'LinkedIn' : 'Imported'} resume`, sections: res.sections });
      onSaved(patch); toast.success('Profile updated. Your job matches now use these skills.'); close();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const box = (k: string, label: string, detail: string) => <li key={k}><label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#ECE8FB] p-3"><input type="checkbox" className="mt-1 h-4 w-4 accent-brand-600" checked={!!pick[k]} onChange={(e) => setPick({ ...pick, [k]: e.target.checked })} /><span className="min-w-0"><b>{label}</b><span className="block break-words text-ink-600">{detail}</span></span></label></li>;
  const found = res && (Object.keys(LISTS) as ListKey[]).filter((k) => res.lists[k].length);
  return <Modal open={open} onClose={close} size="lg" title="Import from LinkedIn or Naukri" subtitle={res ? `Found in ${res.name}. Choose what to add.` : 'Upload your profile or resume file. We never ask for your LinkedIn or Naukri password.'} footer={res ? <><Button variant="outline" onClick={() => setRes(null)}>Choose another file</Button><Button loading={saving} onClick={save}>Add to my profile</Button></> : <Button variant="outline" onClick={close}>Close</Button>}>
    {!res ? <div className="space-y-4 text-sm">
      <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-[#ECE8FB] p-4"><b>From LinkedIn</b><ol className="mt-1 list-decimal space-y-1 pl-5 text-ink-600"><li>Open your own profile on a computer.</li><li>Select <b>More</b> or <b>Resources</b>, then <b>Save to PDF</b>.</li><li>Upload that PDF here.</li></ol></div>
        <div className="rounded-xl border border-[#ECE8FB] p-4"><b>From Naukri</b><ol className="mt-1 list-decimal space-y-1 pl-5 text-ink-600"><li>Open your Naukri profile.</li><li>Download the resume saved there.</li><li>Upload that file here (PDF or DOCX).</li></ol></div></div>
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-300 p-6 font-semibold text-brand-700 hover:bg-brand-50 focus-within:ring-2 focus-within:ring-brand-400"><Upload className="h-5 w-5" />{busy ? 'Reading your file…' : 'Choose a PDF, DOCX or TXT file'}<input type="file" className="sr-only" disabled={busy} accept=".pdf,.docx,.txt" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void read(f); }} /></label>
    </div> : <div className="space-y-3 text-sm"><AiBadge meta={res.meta} />
      {!found.length && !res.basics.length ? <p>Everything in this file is already in your profile.</p> : <ul className="space-y-2">{found.map((k: ListKey) => box(k, `${LISTS[k]} (${res.lists[k].length} new)`, res.lists[k].map(describe[k]).join(' · ')))}{res.basics.map(([k, v]: [string, string]) => box(k, `${LABELS[k]}${profile[k] ? ' (replaces what you have)' : ''}`, v))}</ul>}
      <label className="flex items-center gap-3 rounded-lg bg-brand-50 p-3"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={resume} onChange={(e) => setResume(e.target.checked)} />Also create a resume from this file in Resume Builder</label>
      <p className="text-xs text-ink-500">Check your profile afterwards: files are read automatically and details can be missed.</p></div>}
  </Modal>;
}
