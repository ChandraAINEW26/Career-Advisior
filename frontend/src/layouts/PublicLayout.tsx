import { Link, Outlet } from 'react-router-dom';
import { BrandMark } from '@/components/Illustrations';
import { PageLoader } from '@/components/ui/primitives';
import AppLayout from '@/layouts/AppLayout';
import { useAuth } from '@/store/auth';

/** Pages anyone can open. Signed-in students see them inside the normal app; visitors get a simple header. */
export default function PublicLayout() {
  const { user, status } = useAuth();
  if (status !== 'ready') return <div className="p-8"><PageLoader /></div>;
  if (user) return <AppLayout />;
  return <div className="min-h-screen bg-[#F6F4FD]"><header className="bg-brand-gradient text-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3"><Link to="/login" className="flex items-center gap-3 font-bold"><BrandMark size={34} />AI Career Accelerator</Link><nav className="flex gap-2 text-sm font-semibold"><Link to="/login" className="rounded-xl px-3 py-2 hover:bg-white/10">Sign in</Link><Link to="/register" className="rounded-xl bg-white px-3 py-2 text-brand-700">Register</Link></nav></div></header><main className="mx-auto max-w-6xl px-4 py-6"><Outlet /></main></div>;
}
