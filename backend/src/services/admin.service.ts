import { repo } from '../repositories/index.js';
import { avg, round } from '../utils.js';

/** Institution-level analytics for College Administrator / Placement Officer portals (RBAC demo). */
export async function overview() {
  const [users, profiles, apps, ir, cr, resumes, jobs] = await Promise.all([repo('users').all(), repo('studentProfiles').all(), repo('jobApplications').all(), repo('interviewReports').all(), repo('codingReports').all(), repo('resumes').all(), repo('jobs').all()]);
  const students = users.filter((u) => u.role === 'student');
  return {
    students: students.length, activeStudents: students.filter((u) => u.status === 'active').length, openJobs: jobs.filter((j) => j.status === 'open').length,
    applications: apps.length, selected: apps.filter((a) => a.status === 'Selected').length, interviewsScheduled: apps.filter((a) => a.status === 'Interview Scheduled').length,
    avgAtsScore: round(avg(resumes.map((r) => r.atsScore))), avgInterviewScore: round(avg(ir.map((r) => r.overallScore))), avgCodeScore: round(avg(cr.map((r) => r.score))),
    mentors: users.filter((u) => u.mentorStatus === 'approved').length,
    topTargetRoles: Object.entries(profiles.reduce((m: Record<string, number>, p) => ({ ...m, [p.targetRole]: (m[p.targetRole] || 0) + 1 }), {})).sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, 5).map(([role, count]) => ({ role, count })),
  };
}
export async function students() {
  const [users, profiles, resumes, apps] = await Promise.all([repo('users').find((u) => u.role === 'student'), repo('studentProfiles').all(), repo('resumes').all(), repo('jobApplications').all()]);
  return users.map((u) => { const p = profiles.find((x) => x.userId === u.id); return { id: u.id, name: u.name, email: u.email, college: p?.college, branch: p?.branch, targetRole: p?.targetRole, profileCompletion: p?.profileCompletion, atsScore: Math.max(0, ...resumes.filter((r) => r.userId === u.id).map((r) => r.atsScore)), applications: apps.filter((a) => a.userId === u.id).length }; });
}
