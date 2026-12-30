import { CheckCircle2, Mic, Video, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Robot } from '@/components/Illustrations';
import { Button, Card } from '@/components/ui/primitives';
import { speechSupport } from '@/hooks/useSpeech';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';

export default function StartInterview() {
  const { state } = useLocation() as { state: any };
  const nav = useNavigate();
  const [mic, setMic] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [cam, setCam] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null); const stream = useRef<MediaStream | null>(null);
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);
  if (!state) return <Navigate to="/mock-interview" replace />;
  const count = Number(state.questionCount) || 12;
  const needMedia = state.mode !== 'text';
  const check = async () => {
    try { stream.current = await navigator.mediaDevices.getUserMedia({ audio: true, video: state.mode === 'video' }); setMic('ok'); if (state.mode === 'video') { setCam('ok'); if (video.current) video.current.srcObject = stream.current; } }
    catch { setMic('fail'); if (state.mode === 'video') setCam('fail'); }
  };
  const begin = async () => { setBusy(true); try { stream.current?.getTracks().forEach((t) => t.stop()); const s = await api.post('/interviews/sessions', { type: state.type, role: state.role, experience: state.experience, mode: mode(), questionCount: count }); nav(`/mock-interview/session/${s.id}`); } catch (e) { toast.error(errMsg(e)); setBusy(false); } };
  const mode = () => (needMedia && mic === 'fail' ? 'text' : state.mode);
  const Row = ({ ok, label }: { ok: boolean | null; label: string }) => <li className="flex items-center gap-2 text-sm">{ok === null ? <span className="h-4 w-4 rounded-full border-2 border-ink-300" /> : ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-red-500" />}{label}</li>;
  return (
    <div className="mx-auto max-w-3xl"><Card className="p-8 text-center">
      <Robot size={140} className="mx-auto" /><h1 className="mt-2 text-2xl font-extrabold">You're all set for your {state.role} interview</h1>
      <p className="mx-auto mt-1 max-w-lg text-sm text-ink-500">{state.experience} · {state.type === 'general' ? 'General (HR)' : state.type === 'technical' ? 'Technical' : 'Role specific'} · {state.mode} mode. The AI interviewer will ask {count} questions, up to 3 minutes each. You can pause, skip or end any time.</p>
      <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left"><Row ok={speechSupport.synthesis} label="AI voice (speech synthesis) available" /><Row ok={needMedia ? (mic === 'idle' ? null : mic === 'ok') : true} label={needMedia ? 'Microphone access' : 'Text mode – no microphone needed'} />{state.mode === 'video' && <Row ok={cam === 'idle' ? null : cam === 'ok'} label="Camera access" />}<Row ok={speechSupport.recognition} label={speechSupport.recognition ? 'Live speech-to-text available' : 'Live speech-to-text not supported in this browser – you can type answers'} /></ul>
      {state.mode === 'video' && <video ref={video} autoPlay muted playsInline className={`mx-auto mt-4 h-40 rounded-xl bg-ink-900 ${cam === 'ok' ? '' : 'hidden'}`} />}
      {mic === 'fail' && <p role="alert" className="mx-auto mt-3 max-w-md rounded-lg bg-amber-50 p-2 text-xs text-amber-800 ring-1 ring-amber-200">We couldn't access your {state.mode === 'video' ? 'camera/microphone' : 'microphone'}. The interview will continue in text mode so you can type your answers.</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">{needMedia && mic === 'idle' && <Button variant="outline" onClick={check}>{state.mode === 'video' ? <Video className="h-4 w-4" /> : <Mic className="h-4 w-4" />}Test {state.mode === 'video' ? 'camera & mic' : 'microphone'}</Button>}<Button variant="ghost" onClick={() => nav('/mock-interview')}>Back</Button><Button size="lg" loading={busy} onClick={begin}>{busy ? 'Preparing your questions…' : 'Start Interview'}</Button></div>
    </Card></div>
  );
}
