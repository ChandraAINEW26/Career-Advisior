import { Star } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar, Badge, Button, Card, ErrorState, PageHeader, PageLoader, statusTone } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';
import { ConnectModal } from './Community';

export default function MentorProfile() {
  const { id } = useParams();
  const { data: m, error, reload, refetch } = useApi<any>(() => api.get(`/mentors/${id}`), [id]);
  const [c, setC] = useState(false);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!m) return <PageLoader />;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader breadcrumb={<Link to="/community?tab=mentors" className="link text-sm">← Find a Mentor</Link>} title="Mentor profile" />
      <Card className="p-6"><div className="flex flex-wrap items-start gap-5"><Avatar name={m.name} color={m.avatarColor} size={88} /><div className="min-w-[240px] flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-2xl font-extrabold">{m.name}</h2><Badge tone={statusTone(m.availability)}>{m.availability}</Badge>{m.hiredVia && <Badge tone="green">Hired via platform</Badge>}</div><div className="text-sm text-ink-600">{m.role} · {m.company} · {m.yearsExperience} yrs · {m.industry}</div><div className="mt-1 flex items-center gap-1 text-sm"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{m.rating} ({m.reviews} reviews) · {m.mentees} mentees</div></div>
        {m.requestStatus ? <Badge tone={statusTone(m.requestStatus)} className="capitalize">Request {m.requestStatus}</Badge> : <Button onClick={() => setC(true)}>Connect</Button>}</div>
        <h3 className="mb-1 mt-6 font-bold">About</h3><p className="text-sm text-ink-700">{m.bio}</p>
        <h3 className="mb-1 mt-5 font-bold">Expertise</h3><div className="flex flex-wrap gap-2">{m.technologies.map((t: string) => <Badge key={t}>{t}</Badge>)}</div>
        <h3 className="mb-1 mt-5 font-bold">Languages</h3><p className="text-sm">{m.languages.join(', ')}</p>
        {m.posts?.length > 0 && <><h3 className="mb-1 mt-5 font-bold">Recent posts</h3><ul className="space-y-1 text-sm">{m.posts.map((p: any) => <li key={p.id}><Link to="/community" className="link">{p.title}</Link> <span className="text-xs text-ink-400">· {p.category}</span></li>)}</ul></>}
      </Card>
      <ConnectModal mentor={c ? m : null} onClose={() => setC(false)} onDone={() => void refetch()} />
    </div>
  );
}
