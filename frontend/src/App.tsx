import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PageLoader } from '@/components/ui/primitives';
import AppLayout from '@/layouts/AppLayout';
import AuthLayout from '@/layouts/AuthLayout';
import PublicLayout from '@/layouts/PublicLayout';
import { useAuth } from '@/store/auth';

const L = (f: () => Promise<{ default: React.ComponentType<any> }>) => lazy(f);
const Login = L(() => import('@/pages/Login')); const Register = L(() => import('@/pages/Register')); const Forgot = L(() => import('@/pages/ForgotPassword'));
const Dashboard = L(() => import('@/pages/Dashboard')); const Jobs = L(() => import('@/pages/Jobs')); const LiveJobs = L(() => import('@/pages/LiveJobs')); const Calendar = L(() => import('@/pages/Calendar'));
const ResumeBuilder = L(() => import('@/pages/ResumeBuilder')); const Coach = L(() => import('@/pages/Coach'));
const MockInterview = L(() => import('@/pages/MockInterview')); const StartInterview = L(() => import('@/pages/StartInterview')); const InterviewSession = L(() => import('@/pages/InterviewSession')); const InterviewComplete = L(() => import('@/pages/InterviewComplete'));
const CodeSession = L(() => import('@/pages/CodeSession')); const CodeComplete = L(() => import('@/pages/CodeComplete'));
const InterviewReport = L(() => import('@/pages/InterviewReport')); const CodeReport = L(() => import('@/pages/CodeReport'));
const InterviewPrep = L(() => import('@/pages/InterviewPrep')); const Applications = L(() => import('@/pages/Applications')); const Community = L(() => import('@/pages/Community')); const MentorProfile = L(() => import('@/pages/MentorProfile'));
const Notifications = L(() => import('@/pages/Notifications')); const Profile = L(() => import('@/pages/Profile')); const Settings = L(() => import('@/pages/Settings')); const Preferences = L(() => import('@/pages/Preferences')); const Learning = L(() => import('@/pages/Learning')); const NotFound = L(() => import('@/pages/NotFound'));

function Protected({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const loc = useLocation();
  if (status !== 'ready') return <div className="p-8"><PageLoader /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return <>{children}</>;
}
function Guest({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  if (status !== 'ready') return <div className="p-8 text-white"><PageLoader /></div>;
  return user ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

export default function App() {
  const hydrate = useAuth((s) => s.hydrate);
  useEffect(() => { void hydrate(); }, [hydrate]);
  return (
    <Suspense fallback={<div className="p-8"><PageLoader /></div>}>
      <Routes>
        <Route element={<Guest><AuthLayout /></Guest>}>
          <Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route path="/forgot-password" element={<Forgot />} />
        </Route>
        <Route element={<PublicLayout />}><Route path="/live-jobs" element={<LiveJobs />} /></Route>
        <Route element={<Protected><AppLayout /></Protected>}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/jobs" element={<Jobs />} /><Route path="/saved-jobs" element={<Jobs saved />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/resume-builder" element={<ResumeBuilder />} />
          <Route path="/career-coach" element={<Coach />} />
          <Route path="/mock-interview" element={<MockInterview />} /><Route path="/mock-interview/start" element={<StartInterview />} />
          <Route path="/mock-interview/session/:id" element={<InterviewSession />} /><Route path="/mock-interview/completed/:id" element={<InterviewComplete />} />
          <Route path="/code-test/session/:id" element={<CodeSession />} /><Route path="/code-test/completed/:id" element={<CodeComplete />} />
          <Route path="/reports/interview/:id" element={<InterviewReport />} /><Route path="/reports/code/:id" element={<CodeReport />} />
          <Route path="/interview-prep" element={<InterviewPrep />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/community" element={<Community />} /><Route path="/mentors/:id" element={<MentorProfile />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} /><Route path="/settings" element={<Settings />} /><Route path="/preferences" element={<Preferences />} /><Route path="/learning" element={<Learning />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
