import { useNavigate, useParams } from 'react-router-dom';
import { Confetti, Robot } from '@/components/Illustrations';
import { Button, Card, ErrorState, PageLoader } from '@/components/ui/primitives';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';
import { mmss } from '@/utils/format';

export default function InterviewComplete() {
  const { id } = useParams(); const nav = useNavigate();
  const { data, error, reload } = useApi<any>(() => api.get(`/interviews/sessions/${id}`), [id]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <PageLoader />;
  const answered = data.answers.filter((a: any) => !a.skipped && a.transcript).length;
  return <div className="relative mx-auto max-w-2xl"><div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center"><Confetti /></div><Card className="relative p-10 text-center"><Robot size={150} check className="mx-auto" /><h1 className="mt-3 text-2xl font-extrabold">Interview completed – great job!</h1><p className="mt-1 text-sm text-ink-500">You answered {answered} of {data.questions.length} questions in {mmss(data.elapsedSec)}. Your detailed report with scores, feedback and improvement tips is ready.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3"><Button size="lg" disabled={!data.reportId} onClick={() => nav(`/reports/interview/${data.reportId}`)}>View Report</Button><Button variant="outline" size="lg" onClick={() => nav('/mock-interview')}>Back to Mock Interview</Button></div></Card></div>;
}
