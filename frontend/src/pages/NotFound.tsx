import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/primitives';
export default function NotFound() {
  return <div className="mx-auto max-w-md py-20 text-center"><div className="text-7xl font-extrabold text-brand-600">404</div><h1 className="mt-2 text-xl font-bold">Page not found</h1><p className="mt-1 text-sm text-ink-500">The page you are looking for doesn't exist or has moved.</p><Link to="/dashboard"><Button className="mt-5">Back to dashboard</Button></Link></div>;
}
