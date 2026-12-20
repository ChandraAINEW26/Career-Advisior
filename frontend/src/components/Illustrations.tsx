import { cn } from '@/utils/cn';

/** AI assistant mascot (pure SVG — no raster assets). */
export function Robot({ size = 160, headset = true, className, glow = true, check = false }: { size?: number; headset?: boolean; className?: string; glow?: boolean; check?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={cn('animate-floaty', className)} role="img" aria-label="AI assistant illustration">
      <defs>
        <linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5F3FF" /><stop offset="1" stopColor="#C4B5FD" /></linearGradient>
        <linearGradient id="rv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2B2468" /><stop offset="1" stopColor="#14103A" /></linearGradient>
        <radialGradient id="rg"><stop offset="0" stopColor="#A78BFA" stopOpacity=".55" /><stop offset="1" stopColor="#A78BFA" stopOpacity="0" /></radialGradient>
      </defs>
      {glow && <circle cx="100" cy="100" r="92" fill="url(#rg)" />}
      <rect x="62" y="132" width="76" height="52" rx="22" fill="url(#rb)" stroke="#B9A6FA" strokeWidth="2" />
      <circle cx="100" cy="156" r="7" fill="#6C47EA" /><circle cx="100" cy="156" r="3" fill="#fff" />
      <rect x="40" y="148" width="26" height="14" rx="7" fill="url(#rb)" stroke="#B9A6FA" strokeWidth="2" /><rect x="134" y="148" width="26" height="14" rx="7" fill="url(#rb)" stroke="#B9A6FA" strokeWidth="2" />
      <rect x="44" y="40" width="112" height="96" rx="44" fill="url(#rb)" stroke="#B9A6FA" strokeWidth="2.5" />
      <rect x="56" y="56" width="88" height="64" rx="30" fill="url(#rv)" />
      <ellipse cx="82" cy="88" rx="9" ry="11" fill="#7DD3FC" /><ellipse cx="118" cy="88" rx="9" ry="11" fill="#7DD3FC" />
      <circle cx="85" cy="84" r="3" fill="#fff" /><circle cx="121" cy="84" r="3" fill="#fff" />
      <path d="M88 106q12 9 24 0" stroke="#7DD3FC" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <rect x="96" y="22" width="8" height="20" rx="4" fill="#B9A6FA" /><circle cx="100" cy="20" r="7" fill="#6C47EA" />
      {headset && <><path d="M44 86a56 56 0 0 1 112 0" stroke="#6C47EA" strokeWidth="6" fill="none" strokeLinecap="round" /><rect x="34" y="78" width="16" height="30" rx="8" fill="#6C47EA" /><rect x="150" y="78" width="16" height="30" rx="8" fill="#6C47EA" /><path d="M158 106q0 16-24 20" stroke="#6C47EA" strokeWidth="4" fill="none" /><circle cx="132" cy="126" r="5" fill="#8B66F2" /></>}
      {check && <><circle cx="150" cy="150" r="22" fill="#10B981" stroke="#fff" strokeWidth="4" /><path d="m139 150 8 8 15-16" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>}
    </svg>
  );
}
export function Waveform({ active = true, bars = 14, className, color = '#A78BFA', level = 1 }: { active?: boolean; bars?: number; className?: string; color?: string; level?: number }) {
  return (
    <div className={cn('flex h-10 items-center gap-[3px]', className)} aria-hidden>
      {Array.from({ length: bars }).map((_, i) => (
        <span key={i} className="w-[3px] origin-center rounded-full" style={{ height: `${14 + ((i * 37) % 26)}px`, background: color, opacity: active ? 0.55 + ((i * 13) % 45) / 100 : 0.3, transform: active ? undefined : 'scaleY(.35)', animation: active ? `wave ${0.7 + ((i * 7) % 6) / 10}s ease-in-out ${i * 0.05}s infinite` : undefined, scale: `1 ${Math.max(0.5, Math.min(1.4, level))}` }} />
      ))}
    </div>
  );
}
export function StairsMentor({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 150" className={className} role="img" aria-label="Mentor helping a student climb stairs">
      <rect x="20" y="118" width="200" height="12" rx="6" fill="#DDD6FE" /><rect x="60" y="96" width="160" height="22" fill="#C4B5FD" /><rect x="100" y="74" width="120" height="22" fill="#A78BFA" /><rect x="140" y="52" width="80" height="22" fill="#8B66F2" />
      <path d="M200 52V14" stroke="#4A2FB0" strokeWidth="3" /><path d="M200 14l26 8-26 8z" fill="#F97316" />
      <circle cx="128" cy="40" r="9" fill="#FBBF24" /><rect x="119" y="50" width="18" height="24" rx="8" fill="#6C47EA" />
      <circle cx="86" cy="76" r="8" fill="#F9A8D4" /><rect x="78" y="85" width="16" height="22" rx="7" fill="#3B3760" /><path d="M94 92l22-16" stroke="#3B3760" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
export function Confetti() {
  const c = ['#EF4444', '#F59E0B', '#8B5CF6', '#10B981', '#3B82F6'];
  return <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({ length: 22 }).map((_, i) => <span key={i} className="absolute h-2.5 w-2.5 rotate-45 rounded-[2px] animate-floaty" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 70}%`, background: c[i % c.length], animationDelay: `${(i % 7) * 0.3}s`, opacity: 0.8 }} />)}</div>;
}
export const BrandMark = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden><rect width="64" height="64" rx="16" fill="rgba(255,255,255,.18)" /><path d="M32 14 12 24l20 10 16-8v14h4V24L32 14Zm-12 22v8c0 4 5.4 8 12 8s12-4 12-8v-8l-12 6-12-6Z" fill="#fff" /></svg>
);
