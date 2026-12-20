import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Field } from '@/components/ui/primitives';
import { errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/ui';

const ROLES = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Data Scientist', 'DevOps Engineer', 'UI/UX Designer', 'Product Manager', 'QA Engineer'];
export default function Register() {
  const register = useAuth((s) => s.register);
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', college: '', targetRole: 'Software Engineer', agree: false });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const strength = [/.{8,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(f.password)).length;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v: Record<string, string> = {};
    if (f.name.trim().length < 2) v.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) v.email = 'Enter a valid email';
    if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}/.test(f.password)) v.password = 'Min 8 characters with upper, lower case and a number';
    if (f.confirm !== f.password) v.confirm = 'Passwords do not match';
    if (!f.agree) v.agree = 'Please accept the Terms and Privacy Policy';
    setErr(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try { await register({ name: f.name.trim(), email: f.email.trim(), password: f.password, college: f.college.trim(), targetRole: f.targetRole }); toast.success('Account created. Welcome aboard!'); nav('/dashboard', { replace: true }); }
    catch (ex) { setErr({ form: errMsg(ex) }); } finally { setBusy(false); }
  };
  const wrap = 'text-white [&_.label]:text-white [&_p]:text-red-200';
  return (
    <form onSubmit={submit} noValidate aria-label="Registration form" className="space-y-3.5">
      <div><h2 className="text-3xl font-extrabold">Create account</h2><p className="mt-1 text-white/80">Start your campus-to-career journey</p></div>
      {err.form && <div role="alert" className="rounded-lg bg-red-500/20 px-3 py-2 text-sm ring-1 ring-red-300/50">{err.form}</div>}
      <div className={wrap}><Field label="Full name" error={err.name} required><input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></Field></div>
      <div className={wrap}><Field label="Email" error={err.email} required><input className="input" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></Field></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={wrap}><Field label="College (optional)"><input className="input" value={f.college} onChange={(e) => set('college', e.target.value)} /></Field></div>
        <div className={wrap}><Field label="Target role"><select className="input" value={f.targetRole} onChange={(e) => set('targetRole', e.target.value)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field></div>
      </div>
      <div className={wrap}><Field label="Password" error={err.password} required><input className="input" type="password" value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" />
        <div className="mt-1.5 flex gap-1" aria-hidden>{[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= strength ? (strength >= 4 ? 'bg-emerald-400' : strength >= 3 ? 'bg-amber-400' : 'bg-red-400') : 'bg-white/25'}`} />)}</div></Field></div>
      <div className={wrap}><Field label="Confirm password" error={err.confirm} required><input className="input" type="password" value={f.confirm} onChange={(e) => set('confirm', e.target.value)} autoComplete="new-password" /></Field></div>
      <div className={wrap}><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.agree} onChange={(e) => set('agree', e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-500" />I agree to the Terms and Privacy Policy</label>{err.agree && <p role="alert" className="mt-1 text-xs">{err.agree}</p>}</div>
      <Button type="submit" size="lg" className="w-full !bg-brand-700 bg-none hover:!bg-brand-800" loading={busy}>Create account</Button>
      <p className="text-center text-sm">Already have an account? <Link to="/login" className="font-bold underline">Sign in</Link></p>
    </form>
  );
}
