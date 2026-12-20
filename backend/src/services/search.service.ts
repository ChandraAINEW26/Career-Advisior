import { repo } from '../repositories/index.js';

export async function globalSearch(userId: string, q: string) {
  const t = q.toLowerCase().trim();
  if (t.length < 2) return { query: q, groups: [] };
  const has = (s: string) => s.toLowerCase().includes(t);
  const [jobs, companies, mentors, posts, resources, apps, resumes] = await Promise.all([repo('jobs').all(), repo('companies').all(), repo('mentors').all(), repo('communityPosts').all(), repo('learningResources').all(), repo('jobApplications').find((a) => a.userId === userId), repo('resumes').find((r) => r.userId === userId)]);
  const cm = new Map(companies.map((c) => [c.id, c]));
  const jm = new Map(jobs.map((j) => [j.id, j]));
  const groups = [
    { type: 'Jobs', items: jobs.filter((j) => has(`${j.title} ${cm.get(j.companyId)?.name} ${j.skills.join(' ')}`)).slice(0, 5).map((j) => ({ id: j.id, title: j.title, subtitle: `${cm.get(j.companyId)?.name} · ${j.location.city}`, link: `/jobs?job=${j.id}` })) },
    { type: 'Mentors', items: mentors.filter((m) => has(`${m.name} ${m.role} ${m.company} ${m.technologies.join(' ')}`)).slice(0, 4).map((m) => ({ id: m.id, title: m.name, subtitle: `${m.role} · ${m.company}`, link: `/mentors/${m.id}` })) },
    { type: 'Community', items: posts.filter((p) => has(`${p.title} ${p.tags.join(' ')}`)).slice(0, 4).map((p) => ({ id: p.id, title: p.title, subtitle: p.category, link: `/community?post=${p.id}` })) },
    { type: 'Learning', items: resources.filter((r) => has(`${r.title} ${r.technology} ${r.topicArea}`)).slice(0, 4).map((r) => ({ id: r.id, title: r.title, subtitle: `${r.type} · ${r.level}`, link: '/interview-prep?q=' + encodeURIComponent(q) })) },
    { type: 'My Applications', items: apps.filter((a) => has(`${jm.get(a.jobId)?.title} ${cm.get(a.companyId)?.name}`)).slice(0, 3).map((a) => ({ id: a.id, title: jm.get(a.jobId)?.title, subtitle: `${cm.get(a.companyId)?.name} · ${a.status}`, link: '/applications' })) },
    { type: 'Resumes', items: resumes.filter((r) => has(r.title)).slice(0, 3).map((r) => ({ id: r.id, title: r.title, subtitle: `ATS ${r.atsScore}`, link: '/resume-builder' })) },
  ].filter((g) => g.items.length);
  return { query: q, groups };
}
