import { useCallback, useEffect, useRef, useState } from 'react';

/** Browser Speech Synthesis + Recognition + MediaRecorder with graceful fallbacks. */
const SR: any = typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
export const speechSupport = {
  recognition: !!SR,
  synthesis: typeof window !== 'undefined' && 'speechSynthesis' in window,
  recorder: typeof window !== 'undefined' && typeof (window as any).MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia,
};

export function speak(text: string, opts: { onend?: () => void; rate?: number } = {}) {
  if (!speechSupport.synthesis) { opts.onend?.(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = opts.rate ?? 1; u.pitch = 1;
  const v = window.speechSynthesis.getVoices().find((x) => /en[-_](IN|GB|US)/i.test(x.lang));
  if (v) u.voice = v;
  u.onend = () => opts.onend?.();
  u.onerror = () => opts.onend?.();
  window.speechSynthesis.speak(u);
}
export const stopSpeaking = () => { if (speechSupport.synthesis) window.speechSynthesis.cancel(); };

export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<any>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const raf = useRef<number>(0);
  const finalRef = useRef('');
  const ctxRef = useRef<AudioContext | null>(null);

  const stopMeter = () => { cancelAnimationFrame(raf.current); ctxRef.current?.close().catch(() => {}); ctxRef.current = null; setLevel(0); };

  const start = useCallback(async (initial = '') => {
    setError(null); finalRef.current = initial ? initial + ' ' : ''; setTranscript(initial);
    if (speechSupport.recorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        chunks.current = [];
        const mr = new MediaRecorder(stream);
        mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        mr.start(500);
        mediaRef.current = mr;
        const ctx = new AudioContext(); ctxRef.current = ctx;
        const an = ctx.createAnalyser(); an.fftSize = 256;
        ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        const tick = () => { an.getByteFrequencyData(buf); setLevel(buf.reduce((a, b) => a + b, 0) / buf.length / 128); raf.current = requestAnimationFrame(tick); };
        tick();
      } catch (e: any) { setError(e?.name === 'NotAllowedError' ? 'Microphone permission denied. You can type your answer instead.' : 'Microphone unavailable. You can type your answer instead.'); }
    }
    if (SR) {
      const r = new SR(); r.continuous = true; r.interimResults = true; r.lang = 'en-IN';
      r.onresult = (ev: any) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) finalRef.current += t + ' '; else interim += t;
        }
        setTranscript((finalRef.current + interim).trim());
      };
      r.onerror = (e: any) => { if (e.error !== 'no-speech' && e.error !== 'aborted') setError(e.error === 'not-allowed' ? 'Speech recognition permission denied. You can type your answer instead.' : null); };
      r.onend = () => { if (recRef.current === r && r._keep) { try { r.start(); } catch { /* already started */ } } };
      r._keep = true; recRef.current = r;
      try { r.start(); } catch { /* ignore */ }
    }
    setRecording(true);
  }, []);

  const stop = useCallback((): Promise<{ transcript: string; blob: Blob | null }> => new Promise((resolve) => {
    if (recRef.current) { recRef.current._keep = false; try { recRef.current.stop(); } catch { /* ignore */ } recRef.current = null; }
    stopMeter();
    const finish = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; setRecording(false); resolve({ transcript: (finalRef.current + '').trim(), blob: chunks.current.length ? new Blob(chunks.current, { type: 'audio/webm' }) : null }); };
    const mr = mediaRef.current;
    if (mr && mr.state !== 'inactive') { mr.onstop = finish; mr.stop(); } else finish();
    mediaRef.current = null;
  }), []);

  useEffect(() => () => { if (recRef.current) { recRef.current._keep = false; recRef.current.stop?.(); } streamRef.current?.getTracks().forEach((t) => t.stop()); stopMeter(); stopSpeaking(); }, []);
  const setText = (t: string) => { finalRef.current = t; setTranscript(t); };
  return { recording, transcript, level, error, start, stop, setText };
}

// ---- Tiny IndexedDB store so recorded answers can be replayed in the report on the same device ----
const DB = 'aca-audio';
function openDb(): Promise<IDBDatabase> { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('clips'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
export async function saveClip(key: string, blob: Blob) { try { const db = await openDb(); await new Promise<void>((res, rej) => { const tx = db.transaction('clips', 'readwrite'); tx.objectStore('clips').put(blob, key); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); } catch { /* storage unavailable */ } }
export async function loadClip(key: string): Promise<Blob | null> { try { const db = await openDb(); return await new Promise((res) => { const r = db.transaction('clips').objectStore('clips').get(key); r.onsuccess = () => res((r.result as Blob) || null); r.onerror = () => res(null); }); } catch { return null; } }
