import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { config } from '../src/config.js';
import { adzunaUrl, isSenior, resetLiveJobs } from '../src/services/live-jobs.service.js';
import { api, login } from './helpers.js';

const fixture = (n: string) => path.join(import.meta.dirname, 'fixtures', n);
let h: Record<string, string>;
beforeAll(async () => { h = (await login('chandra@example.com', 'test@1234')).h; });

describe('profile import', () => {
  it('reads a LinkedIn PDF export, including two roles at one company', async () => {
    const r = await api().post('/api/profile/import').set(h).attach('file', fixture('linkedin.pdf'));
    expect(r.status).toBe(200);
    expect(r.body.source).toBe('LinkedIn');
    expect(r.body.sections.personal).toMatchObject({ fullName: 'Kavya Menon', email: 'kavya.menon@example.com', phone: '+919876543210' });
    const p = r.body.profile;
    expect(p.basics).toMatchObject({ headline: 'Backend Developer | Java | Spring Boot', location: 'Hyderabad, Telangana, India', linkedin: 'www.linkedin.com/in/kavya-menon-42', about: 'MCA graduate who builds reliable web services. Interested in fintech.' });
    expect(p.internships.map((x: any) => [x.role, x.company, x.startDate, x.endDate])).toEqual([
      ['Software Engineer', 'Acme Labs', 'July 2025', 'Present'], ['Software Engineer Intern', 'Acme Labs', 'January 2025', 'June 2025'], ['Web Trainee', 'Brightcode', 'June 2024', 'August 2024'],
    ]);
    expect(p.internships[0].description).toBe('Built 6 REST APIs used by 2,000 students. Cut report time from 40s to 9s with database indexes.');
    expect(p.internships[2].description).toContain('admissions portal');
    expect(p.education).toMatchObject([{ institution: 'Osmania University', degree: 'Master of Computer Applications - MCA, Computer Science', startYear: 2023, endYear: 2025 }, { institution: 'Nizam College', startYear: 2020 }]);
    expect(p.skills.map((s: any) => s.name)).toEqual(expect.arrayContaining(['Spring Boot', 'PostgreSQL', 'Microservices', 'Java', 'React']));
    expect(p.languages[0]).toEqual({ name: 'English', level: 'Full Professional' });
    expect(p.certifications[0].name).toBe('AWS Cloud Practitioner');
    expect((await api().get('/api/profile').set(h)).body.skills).toEqual([]); // nothing saved yet
  });
  it('uses resume skills for matching, which fills "For You"', async () => {
    const count = async () => (await api().get('/api/jobs?tab=foryou').set(h)).body.counts.foryou;
    expect(await count()).toBe(0);
    await api().post('/api/resumes').set(h).send({ title: 'R', sections: { personal: {}, summary: '', experience: [], education: [], projects: [], internships: [], certifications: [], languages: [], links: [], skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'MongoDB', 'REST APIs', 'Git', 'CSS', 'HTML', 'Docker', 'Express'] } });
    expect(await count()).toBeGreaterThan(0);
  });
});

describe('live jobs', () => {
  let server: http.Server; let calls: URL[] = []; let broken = false;
  const ad = (id: string, x: object = {}) => ({ id, title: '<strong>React</strong> Developer &amp; Tester', description: 'We need <b>React</b> and Docker skills…', company: { display_name: 'Real Co' }, location: { display_name: 'Hyderabad, Telangana' }, created: '2026-12-29T10:00:00Z', redirect_url: `http://www.adzuna.in/land/ad/${id}?x=1`, salary_min: 500000, salary_max: 800000, salary_is_predicted: '0', contract_time: 'full_time', ...x });
  beforeAll(async () => {
    server = http.createServer((req, res) => {
      calls.push(new URL(req.url!, 'http://x'));
      res.writeHead(broken ? 500 : 200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ count: 145, results: [ad('9', { title: 'SVP and Head of Technology', description: 'Our R&D team. Go to our site.' }), ad('1'), ad('1b'), ad('2', { salary_is_predicted: '1', company: { display_name: 'Second Co' } }), ad('3', { redirect_url: 'https://evil.example/adzuna.in' })] }));
    });
    await new Promise<void>((r) => { server.listen(0, '127.0.0.1', r); });
  });
  beforeEach(() => { calls = []; broken = false; resetLiveJobs(); Object.assign(config.adzuna, { appId: 'id', appKey: 'secret-key', dailyLimit: 100, country: 'in', baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1/api` }); });
  afterAll(() => { server.close(); });

  it('says so when keys are missing', async () => {
    config.adzuna.appKey = '';
    expect((await api().get('/api/live-jobs')).body).toMatchObject({ status: 'not_configured', jobs: [] });
  });
  it('is public, cleans adverts, hides estimated salaries, foreign links and totals', async () => {
    const r = await api().get('/api/live-jobs?what=react&where=Hyderabad');
    expect(r.status).toBe(200);
    expect(calls[0].pathname).toBe('/v1/api/jobs/in/search/1');
    expect(calls[0].searchParams.get('where')).toBe('Hyderabad');
    expect(r.body.jobs.map((j: any) => j.id)).toEqual(['1', '2']);
    expect(r.body.jobs[0]).toMatchObject({ title: 'React Developer & Tester', url: 'https://www.adzuna.in/land/ad/1?x=1', salary: { min: 500000, max: 800000 }, type: 'Full-time', skills: ['React', 'Docker', 'Testing'].filter((s) => r.body.jobs[0].skills.includes(s)) });
    expect(r.body.jobs[0].skills).toEqual(expect.arrayContaining(['React', 'Docker']));
    expect(r.body.jobs[1].salary).toBeNull();
    expect(r.body.hasMore).toBe(true);
    expect(JSON.stringify(r.body)).not.toMatch(/secret-key|"count"/);
  });
  it('reuses recent results, shares simultaneous searches and stops at the daily limit', async () => {
    await Promise.all([1, 2, 3].map(() => api().get('/api/live-jobs?what=java')));
    await api().get('/api/live-jobs?what=JAVA');
    expect(calls).toHaveLength(1);
    config.adzuna.dailyLimit = 1;
    expect((await api().get('/api/live-jobs?what=python')).body.status).toBe('limit');
    expect((await api().get('/api/live-jobs?what=java')).body.status).toBe('ok');
  });
  it('hides senior roles unless asked, without a second search, and ignores stray letters as skills', async () => {
    expect((await api().get('/api/live-jobs?what=x')).body.jobs.map((j: any) => j.id)).toEqual(['1', '2']);
    const all = (await api().get('/api/live-jobs?what=x&level=any')).body.jobs;
    expect(all[0]).toMatchObject({ id: '9', skills: [] });
    expect(calls).toHaveLength(1);
    expect(isSenior('Software Engineer', '5+ years of experience')).toBe(true); expect(isSenior('Developer', '6 to 9 yrs')).toBe(true);
    for (const t of ['0-2 years', '2 years', 'a 30 years old company', 'Work with senior engineers']) expect(isSenior('Graduate Engineer', t), t).toBe(false);
  });
  it('reports an outage without failing', async () => { broken = true; expect((await api().get('/api/live-jobs?what=go')).body.status).toBe('unavailable'); });
  it('accepts only Adzuna links', () => {
    expect(adzunaUrl('https://www.adzuna.co.uk/a')).toBeTruthy(); expect(adzunaUrl('https://adzuna.com.br/a')).toBeTruthy();
    for (const u of ['javascript:alert(1)', 'https://adzuna.in.evil.com/', 'https://notadzuna.in/', 'https://adzuna.in@evil.com/', 'x']) expect(adzunaUrl(u)).toBeUndefined();
  });
  it('tracks an outside application through the normal workflow without using the weekly limit', async () => {
    const job = { id: '1', title: 'React Developer', company: 'Real Co', location: 'Hyderabad', url: 'https://www.adzuna.in/land/ad/1' };
    expect((await api().post('/api/live-jobs/track').send(job)).status).toBe(401);
    expect((await api().post('/api/live-jobs/track').set(h).send({ ...job, url: 'https://evil.example' })).status).toBe(400);
    const used = async () => (await api().get('/api/dashboard').set(h)).body.stats.weekly.used;
    const before = await used();
    const t = await api().post('/api/live-jobs/track').set(h).send(job);
    expect(t.status).toBe(201);
    expect(await used()).toBe(before);
    expect((await api().post('/api/live-jobs/track').set(h).send(job)).status).toBe(409);
    const row = (await api().get('/api/applications').set(h)).body.items.find((a: any) => a.id === t.body.id);
    expect(row).toMatchObject({ job: { title: 'React Developer', url: job.url }, company: { name: 'Real Co' } });
    const s = await api().post(`/api/applications/${t.body.id}/schedule-interview`).set(h).send({ start: new Date(Date.now() + 86400000).toISOString() });
    expect(s.body.event).toMatchObject({ company: 'Real Co', title: 'Interview – React Developer' });
    expect((await api().get('/api/search?q=real co').set(h)).body.groups.some((g: any) => g.type === 'My Applications')).toBe(true);
    expect((await api().get('/api/live-jobs/me').set(h)).body.tracked).toContain('adz_1');
    expect((await api().get('/api/jobs?tab=all&q=real co').set(h)).body.total).toBe(0);
  });
});
