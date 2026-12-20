import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Field } from '@/components/ui/primitives';
import { api, errMsg } from '@/services/api';

export default function ForgotPassword() {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [info, setInfo] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const wrap = 'text-white [&_.label]:text-white [&_p]:text-red-200';
  const request = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address');
    setBusy(true);
    try { const r = await api.post('/auth/forgot-password', { email }); setInfo(r.message); if (r.devResetToken) setToken(r.devResetToken); setStep('reset'); } catch (ex) { setErr(errMsg(ex)); } finally { setBusy(false); }
  };
  const reset = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    setBusy(true);
    try { await api.post('/auth/reset-password', { token, password }); setStep('done'); } catch (ex) { setErr(errMsg(ex)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <div><h2 className="text-3xl font-extrabold">Forgot password</h2><p className="mt-1 text-white/80">{step === 'request' ? "Enter your email and we'll send you a reset link." : step === 'reset' ? 'Set a new password.' : 'All set!'}</p></div>
      {err && <div role="alert" className="rounded-lg bg-red-500/20 px-3 py-2 text-sm ring-1 ring-red-300/50">{err}</div>}
      {step === 'request' && <form onSubmit={request} className="space-y-4" noValidate><div className={wrap}><Field label="Email"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field></div><Button type="submit" size="lg" loading={busy} className="w-full !bg-brand-700 bg-none">Send reset link</Button></form>}
      {step === 'reset' && <form onSubmit={reset} className="space-y-4" noValidate>
        <p className="rounded-lg bg-white/10 p-3 text-sm">{info}<br /><span className="text-white/70">Email delivery is simulated in this build — the reset token is pre-filled below.</span></p>
        <div className={wrap}><Field label="Reset token"><input className="input font-mono text-xs" value={token} onChange={(e) => setToken(e.target.value)} /></Field></div>
        <div className={wrap}><Field label="New password" hint="Min 8 chars with upper, lower case and a number"><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></Field></div>
        <Button type="submit" size="lg" loading={busy} className="w-full !bg-brand-700 bg-none">Update password</Button></form>}
      {step === 'done' && <p className="rounded-lg bg-emerald-500/20 p-3 text-sm ring-1 ring-emerald-300/40">Your password has been updated. You can now sign in.</p>}
      <p className="text-center text-sm"><Link to="/login" className="font-bold underline">Back to sign in</Link></p>
    </div>
  );
}
