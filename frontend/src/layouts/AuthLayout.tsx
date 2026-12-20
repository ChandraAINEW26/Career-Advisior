import { BarChart3, Briefcase, Code2, FileText, Users } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { BrandMark, Robot } from '@/components/Illustrations';
import { ToastHost } from '@/components/ui/overlays';

const points = [[Briefcase, 'Discover relevant jobs'], [FileText, 'Build an ATS-friendly resume'], [Code2, 'Practice AI mock interviews'], [BarChart3, 'Get personalized career guidance'], [Users, 'Connect with mentors and industry professionals']] as const;
export default function AuthLayout() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[radial-gradient(1200px_600px_at_10%_-10%,#8B66F2_0%,transparent_60%),linear-gradient(135deg,#2B1B7A_0%,#4A2FB0_45%,#6C47EA_100%)] text-white">
      <div className="pointer-events-none absolute -right-40 top-20 h-[520px] w-[520px] rounded-full bg-white/5 blur-3xl" />
      <div className="relative mx-auto grid min-h-full max-w-7xl items-center gap-10 px-5 py-8 lg:grid-cols-[1.1fr_.9fr] lg:px-10">
        <section className="hidden lg:block">
          <Link to="/login" className="mb-10 flex items-center gap-3 text-xl font-bold"><BrandMark size={40} />Career Accelerator</Link>
          <h1 className="text-5xl font-extrabold leading-tight tracking-tight">From Campus to Career.<br />From Potential to Possibility.</h1>
          <p className="mt-4 max-w-lg text-lg text-white/80">Your AI-powered companion for every step of the career journey — from skill building and interview preparation to the right job and mentorship.</p>
          <ul className="mt-8 space-y-3">{points.map(([I, t]) => <li key={t} className="flex items-center gap-3 text-lg"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25"><I className="h-5 w-5" /></span>{t}</li>)}</ul>
          <Robot size={150} className="mt-6" />
        </section>
        <section className="mx-auto w-full max-w-md"><div className="rounded-3xl bg-white/10 p-7 shadow-2xl ring-1 ring-white/25 backdrop-blur-xl sm:p-8"><Outlet /></div></section>
      </div>
      <ToastHost />
    </div>
  );
}
