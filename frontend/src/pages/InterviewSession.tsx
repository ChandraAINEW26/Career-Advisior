import { CheckCircle2, Mic, Pause, Play, SkipForward, Square, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Robot, Waveform } from '@/components/Illustrations';
import { Badge, Button, Card, ErrorState, PageLoader, Progress, Textarea } from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/overlays';
import { saveClip, speak, speechSupport, stopSpeaking, useRecorder } from '@/hooks/useSpeech';
import { useApi } from '@/hooks/useApi';
import { api, errMsg } from '@/services/api';
import { toast } from '@/store/ui';
import { cn } from '@/utils/cn';
import { mmss } from '@/utils/format';

const LIMIT = 180;
export default function InterviewSession() {
  const { id } = useParams(); const nav = useNavigate();
  const { data: s, error, reload } = useApi<any>(() => api.get(`/interviews/sessions/${id}`), [id]);
  const rec = useRecorder();
  const [idx, setIdx] = useState(0); const [left, setLeft] = useState(LIMIT); const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState<'asking' | 'answering' | 'saving'>('asking'); const [typed, setTyped] = useState('');
  const [total, setTotal] = useState(0); const [confirmEnd, setConfirmEnd] = useState(false); const [done, setDone] = useState(false);
  const video = useRef<HTMLVideoElement>(null); const vstream = useRef<MediaStream | null>(null);
  const textMode = s?.mode === 'text' || (!speechSupport.recorder && !speechSupport.recognition);
  const q = s?.questions?.[idx];
  useEffect(() => { if (s) { if (s.status === 'completed') nav(`/mock-interview/completed/${s.id}`, { replace: true }); setIdx(Math.min(s.currentIndex || 0, s.questions.length - 1)); setTotal(s.elapsedSec || 0); } }, [s, nav]);
  // ask the question
  useEffect(() => {
    if (!q) return; setPhase('asking'); setLeft(LIMIT); setTyped('');
    if (s.mode === 'text') { setPhase('answering'); return; }
    speak(q.text, { onend: () => { setPhase('answering'); if (!textMode) void rec.start(); } });
    return () => stopSpeaking();
     
  }, [q?.questionId]);
  useEffect(() => { if (s?.mode === 'video') navigator.mediaDevices?.getUserMedia({ video: true }).then((st) => { vstream.current = st; if (video.current) video.current.srcObject = st; }).catch(() => undefined); return () => vstream.current?.getTracks().forEach((t) => t.stop()); }, [s?.mode]);
  // timer
  useEffect(() => { if (paused || phase !== 'answering' || done) return; const t = setInterval(() => { setLeft((l) => l - 1); setTotal((x) => x + 1); }, 1000); return () => clearInterval(t); }, [paused, phase, done]);
  const next = useCallback(async (skipped = false) => {
    if (!q || phase === 'saving') return;
    setPhase('saving'); stopSpeaking();
    let transcript = typed; let blob: Blob | null = null;
    if (!textMode && rec.recording) { const r = await rec.stop(); transcript = r.transcript || rec.transcript || typed; blob = r.blob; }
    else if (!textMode) transcript = rec.transcript || typed;
    try {
      const last = idx >= s.questions.length - 1;
      await api.post(`/interviews/sessions/${id}/answers`, { questionId: q.questionId, transcript: skipped ? '' : transcript, durationSec: LIMIT - left, skipped, currentIndex: Math.min(idx + 1, s.questions.length - 1), elapsedSec: total });
      if (blob && id) void saveClip(`${id}:${q.questionId}`, blob);
      if (last) { setDone(true); await api.post(`/interviews/sessions/${id}/complete`, { elapsedSec: total }); nav(`/mock-interview/completed/${id}`); } else setIdx(idx + 1);
    } catch (e) { toast.error(errMsg(e)); setDone(false); setPhase('answering'); }
  }, [q, phase, typed, textMode, rec, idx, s, id, left, total, nav]);
  useEffect(() => { if (left <= 0 && phase === 'answering' && !paused) void next(false); }, [left, phase, paused, next]);
  const endNow = async () => { try { stopSpeaking(); if (rec.recording) await rec.stop(); setDone(true); await api.post(`/interviews/sessions/${id}/complete`, { elapsedSec: total }); nav(`/mock-interview/completed/${id}`); } catch (e) { toast.error(errMsg(e)); setConfirmEnd(false); setDone(false); } };
  const togglePause = async () => { if (!paused) { stopSpeaking(); if (rec.recording) await rec.stop(); await api.patch(`/interviews/sessions/${id}/progress`, { status: 'paused', currentIndex: idx, elapsedSec: total }).catch(() => undefined); setPaused(true); } else { setPaused(false); if (!textMode) void rec.start(typed || rec.transcript); await api.patch(`/interviews/sessions/${id}/progress`, { status: 'in_progress' }).catch(() => undefined); } };
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!s || !q) return <PageLoader />;
  if (done) return <Card className="mx-auto max-w-xl p-10 text-center" ><div role="status"><Robot size={120} className="mx-auto" glow /><h2 className="mt-3 text-xl font-bold">Evaluating your answers…</h2><p className="mt-1 text-sm text-ink-500">Your report opens as soon as it is ready. This can take up to a minute.</p></div></Card>;
  const answerText = textMode ? typed : rec.transcript || typed;
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Badge tone="purple">Question {idx + 1} of {s.questions.length}</Badge><Badge tone="gray">{q.category}</Badge></div><div className={cn('flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold', left < 30 ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-700')} role="timer" aria-label="Time left for this answer">{mmss(Math.max(left, 0))}</div></div>
          <Progress value={((idx + (phase === 'saving' ? 1 : 0)) / s.questions.length) * 100} className="mb-5" />
          <div className="flex items-start gap-4"><Robot size={96} headset glow={phase === 'asking'} /><div className="flex-1"><div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-brand-600">{phase === 'asking' ? <><Volume2 className="h-3.5 w-3.5" />AI interviewer is speaking…</> : paused ? 'Paused' : 'Your turn – answer now'}</div><h2 className="text-xl font-bold leading-snug">{q.text}</h2><Button size="sm" variant="ghost" className="mt-1" onClick={() => speak(q.text)}><Volume2 className="h-3.5 w-3.5" />Replay question</Button></div></div>
          {s.mode === 'video' && <video ref={video} autoPlay muted playsInline className="mt-4 h-36 rounded-xl bg-ink-900" />}
          <div className="mt-5 rounded-xl border border-[#ECE8FB] bg-brand-50/40 p-4">
            {!textMode && <div className="mb-3 flex items-center gap-3"><Waveform active={rec.recording && !paused} level={rec.level + 0.2} /><span className="text-xs text-ink-500">{rec.recording ? 'Listening… speak naturally' : phase === 'asking' ? 'Microphone starts after the question' : 'Microphone off'}</span>{rec.error && <span className="text-xs text-amber-700">{rec.error}</span>}</div>}
            <label className="mb-1 block text-xs font-semibold text-ink-600">{textMode ? 'Type your answer' : 'Live transcript (editable)'}</label>
            <Textarea rows={5} aria-label="Your answer" value={textMode ? typed : rec.transcript || typed} disabled={phase !== 'answering' || paused} onChange={(e) => { setTyped(e.target.value); rec.setText(e.target.value); }} placeholder={textMode ? 'Type your answer here…' : 'Your spoken answer appears here'} />
            <div className="mt-1 text-right text-[11px] text-ink-400">{answerText.trim().split(/\s+/).filter(Boolean).length} words</div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><div className="flex gap-2"><Button variant="outline" onClick={togglePause} disabled={phase !== 'answering' && !paused}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}{paused ? 'Resume' : 'Pause'}</Button><Button variant="ghost" onClick={() => next(true)} disabled={phase !== 'answering' || paused}><SkipForward className="h-4 w-4" />Skip</Button></div>
            <div className="flex gap-2"><Button variant="danger" onClick={() => setConfirmEnd(true)}><Square className="h-4 w-4" />End interview</Button><Button loading={phase === 'saving'} disabled={phase !== 'answering' || paused || !answerText.trim()} onClick={() => next(false)}>{idx === s.questions.length - 1 ? 'Finish' : 'Stop & Next'}</Button></div></div>
        </Card>
      </div>
      <Card className="h-fit p-5"><h3 className="mb-3 font-bold">Interview flow</h3><div className="mb-3 text-xs text-ink-500">{s.role} · {s.experience}</div><ol className="space-y-1.5">{s.questions.map((x: any, i: number) => <li key={x.questionId} className={cn('flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm', i === idx && 'bg-brand-100 font-semibold')}>{i < idx ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : i === idx ? <Mic className="h-4 w-4 shrink-0 text-brand-600" /> : <span className="h-4 w-4 shrink-0 rounded-full border border-ink-300" />}<span className="truncate">Question {i + 1}</span></li>)}</ol><div className="mt-4 border-t border-[#ECE8FB] pt-3 text-xs text-ink-500">Elapsed {mmss(total)} · Answers are evaluated by {s.source === 'mock' ? 'a simulated AI engine' : 'the AI service'} after you finish.</div></Card>
      <ConfirmDialog open={confirmEnd} danger onClose={() => setConfirmEnd(false)} onConfirm={endNow} title="End the interview now?" confirmLabel="End & get report" message="Unanswered questions will be marked skipped and your report will be generated from the answers so far." />
    </div>
  );
}
