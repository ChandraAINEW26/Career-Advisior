import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Field } from '@/components/ui/primitives';
import { errMsg } from '@/services/api';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/ui';

export default function Login() {
  const login = useAuth((s) => s.login);
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ email?: string; password?: string; form?: string }>({});
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v: typeof err = {};
    if (!email.trim()) v.email = 'Enter your email or username'; else if (!/^\S+@\S+\.\S+$/.test(email.trim())) v.email = 'Enter a valid email address';
    if (!password) v.password = 'Enter your password';
    setErr(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try { await login(email.trim(), password, remember); toast.success('Welcome back!'); nav(loc.state?.from || '/dashboard', { replace: true }); }
    catch (ex) { setErr({ form: errMsg(ex) }); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate aria-label="Sign in form" className="space-y-4">
      <div><h2 className="text-3xl font-extrabold">Sign In</h2><p className="mt-1 text-white/80">Access your AI Career Accelerator account</p></div>
      {err.form && <div role="alert" className="rounded-lg bg-red-500/20 px-3 py-2 text-sm ring-1 ring-red-300/50">{err.form}</div>}
      <div className="text-white [&_.label]:text-white [&_p]:text-red-200">
        <Field label="Email / Username" error={err.email}>
          <div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" /><input className="input pl-9" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email or username" aria-invalid={!!err.email} /></div>
        </Field>
      </div>
      <div className="text-white [&_.label]:text-white [&_p]:text-red-200">
        <Field label="Password" error={err.password}>
          <div className="relative"><Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" /><input className="input pl-9 pr-10" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" aria-invalid={!!err.password} />
            <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
        </Field>
      </div>
      <div className="flex items-center justify-between text-sm">
        <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-brand-500" />Remember me</label>
        <Link to="/forgot-password" className="font-medium underline-offset-2 hover:underline">Forgot password?</Link>
      </div>
      <Button type="submit" size="lg" className="w-full !bg-brand-700 bg-none hover:!bg-brand-800" loading={busy}>Sign In</Button>
      <button type="button" onClick={() => { setEmail('arjun.reddy@example.com'); setPassword('Demo@1234'); }} className="w-full rounded-lg border border-white/30 py-2 text-sm text-white/90 hover:bg-white/10">Use demo account (Arjun Reddy)</button>
      <p className="border-t border-white/20 pt-4 text-center text-sm">New to AI Career Accelerator? <Link to="/register" className="font-bold underline">Register now</Link></p>
      <p className="text-center text-xs text-white/70">By continuing, you agree to our <span className="underline">Terms</span> and <span className="underline">Privacy Policy</span>.</p>
    </form>
  );
}
