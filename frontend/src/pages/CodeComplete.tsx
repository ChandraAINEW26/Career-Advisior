import { useNavigate, useParams } from 'react-router-dom';
import { Confetti, Robot } from '@/components/Illustrations';
import { Button, Card, ErrorState, PageLoader } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';

export default function CodeComplete() {
  const { id } = useParams(); const nav = useNavigate();
  const { data, error, reload } = useApi<any>(() => api.get(`/coding/sessions/${id}`), [id]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <PageLoader />;
  return <div className="relative mx-auto max-w-2xl"><div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center"><Confetti /></div><Card className="relative p-10 text-center"><Robot size={150} check headset={false} className="mx-auto" /><h1 className="mt-3 text-2xl font-extrabold">Code test completed!</h1><p className="mt-1 text-sm text-ink-500">You submitted {data.submissions.length} of {data.problems.length} problem(s). Your report with test-case results, complexity and feedback is ready.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3"><Button size="lg" disabled={!data.reportId} onClick={() => nav(`/reports/code/${data.reportId}`)}>View Report</Button><Button variant="outline" size="lg" onClick={() => nav('/mock-interview?tab=code')}>Back to Code Test</Button></div></Card></div>;
}
