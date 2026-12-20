// Transactional / activity seed data: applications, resumes, ATS, chat, interviews, reports,
// coding sessions, resources, plans, mentors, community, calendar, notifications, settings.
import { rnd, rint, pick, sample, pad, at, monday, initials } from './lib.mjs';
import { users, studentProfiles, companies, jobs, skills, careerRoadmaps } from './core.mjs';
import { buildQuestions } from './questions.mjs';
import { buildCoding } from './coding.mjs';

const co = (id) => companies.find((c) => c.id === id);
const profile = (uid) => studentProfiles.find((p) => p.userId === uid);
const ARJUN = 'u_001';

export function build() {
  const out = {};

  // ---------- Saved jobs ----------
  const savedJobs = [];
  const arjunSaved = ['job_001', 'job_004', 'job_012', 'job_015', 'job_023', 'job_031', 'job_040', 'job_052', 'job_066', 'job_073', 'job_081', 'job_099'];
  arjunSaved.forEach((jobId, i) => savedJobs.push({ id: `sj_${pad(savedJobs.length + 1)}`, userId: ARJUN, jobId, savedAt: at(-i - 1, 11) }));
  for (let u = 2; u <= 6; u++) for (let k = 0; k < 3; k++) savedJobs.push({ id: `sj_${pad(savedJobs.length + 1)}`, userId: `u_${pad(u)}`, jobId: jobs[rint(0, 149)].id, savedAt: at(-rint(1, 20), 12) });
  out.savedJobs = savedJobs;

  // ---------- Resumes ----------
  const resumes = [];
  const arjunP = profile(ARJUN);
  const baseSections = (p) => ({
    personal: { fullName: p.fullName, headline: p.headline.split('|')[1]?.trim() || p.targetRole, email: p.email, phone: p.phone, location: p.location, linkedin: p.linkedin, github: p.github, portfolio: p.portfolio },
    summary: p.userId === ARJUN
      ? 'Final-year B.Tech CSE student with hands-on experience building full-stack web applications using React, Node.js and Java. Delivered a campus event platform used by 1,200+ students and improved dashboard performance by 35% during an internship at Quest Global. Strong foundation in data structures, algorithms and databases; eager to contribute as a Software Engineer.'
      : `Motivated final-year student with project experience targeting ${p.targetRole} roles. Skilled in ${p.skills.slice(0, 4).map((s) => s.name).join(', ')} with a record of delivering academic projects end-to-end.`,
    experience: p.internships.map((i) => ({ id: i.id, title: i.role, company: i.company, location: 'Bengaluru, India', start: i.startDate, end: i.endDate, current: false, bullets: [i.description, 'Collaborated with a team of 5 engineers using Agile and Git-based workflows.', 'Wrote unit tests that raised coverage on assigned modules to 80%.'] })),
    education: p.education.map((e) => ({ id: e.id, degree: e.degree, institution: e.institution, start: String(e.startYear), end: String(e.endYear), grade: e.grade })),
    skills: p.skills.map((s) => s.name),
    projects: p.projects.map((pr) => ({ id: pr.id, name: pr.name, description: pr.description, tech: pr.tech, link: pr.link })),
    internships: [],
    certifications: p.certifications.map((c) => ({ id: c.id, name: c.name, issuer: c.issuer, year: String(c.year) })),
    languages: p.languages,
    links: [],
  });
  const addResume = (r) => resumes.push({ id: `res_${pad(resumes.length + 1)}`, template: 'modern', isPrimary: false, type: 'built', fileName: '', tailoredFor: null, sectionOrder: ['Header', 'Professional Summary', 'Work Experience', 'Education', 'Key Skills', 'Projects', 'Internships', 'Certifications', 'Website & Social Media', 'Languages'], ...r });
  addResume({ userId: ARJUN, title: 'Arjun_Reddy_Resume', fileName: 'Arjun_Reddy_Resume.pdf', targetRole: 'Software Engineer', isPrimary: true, sections: baseSections(arjunP), atsScore: 82, updatedAt: at(-3, 10, 24), createdAt: at(-60) });
  const tailored = baseSections(arjunP);
  tailored.summary = 'Backend-focused CS student skilled in Java, Spring Boot and SQL with a REST API project serving authenticated analytics endpoints. Passionate about clean architecture, testing and scalable systems.';
  addResume({ userId: ARJUN, title: 'Arjun_Reddy_Backend_Resume', fileName: 'Arjun_Reddy_Backend_Resume.pdf', targetRole: 'Backend Developer', sections: tailored, atsScore: 76, updatedAt: at(-12), createdAt: at(-40), tailoredFor: { jobId: 'job_003' } });
  addResume({ userId: ARJUN, title: 'Arjun_Reddy_Resume_Draft_v1', fileName: 'Arjun_Reddy_Resume_Draft_v1.docx', type: 'uploaded', targetRole: 'Software Engineer', sections: { ...baseSections(arjunP), summary: '' }, rawText: 'Arjun Reddy – B.Tech CSE – Python, Java, React – CampusConnect, SmartAttend', atsScore: 58, updatedAt: at(-70), createdAt: at(-70) });
  for (let u = 2; u <= 8; u++) {
    const p = profile(`u_${pad(u)}`);
    addResume({ userId: p.userId, title: `${p.fullName.replace(' ', '_')}_Resume`, fileName: `${p.fullName.replace(' ', '_')}_Resume.pdf`, targetRole: p.targetRole, isPrimary: true, sections: baseSections(p), atsScore: rint(60, 90), updatedAt: at(-rint(2, 40)), createdAt: at(-rint(40, 90)) });
  }
  out.resumes = resumes;

  out.coverLetters = [
    { id: 'cl_001', userId: ARJUN, resumeId: 'res_001', jobId: 'job_001', title: 'Cover Letter – Software Engineer', content: `Dear Hiring Manager,\n\nI am excited to apply for the Software Engineer role at ${co(jobs[0].companyId).name}. As a final-year B.Tech CSE student who built CampusConnect — a platform used by 1,200+ students — I enjoy turning real problems into reliable software.\n\nDuring my internship at Quest Global I improved dashboard load time by 35% and learned how production teams collaborate through code reviews and CI. I would love to bring the same ownership to your team.\n\nThank you for your consideration.\n\nSincerely,\nArjun Reddy`, updatedAt: at(-5) },
    { id: 'cl_002', userId: 'u_002', resumeId: 'res_004', jobId: null, title: 'General Cover Letter', content: 'Dear Hiring Manager,\n\nI am writing to express my interest in design roles at your organisation...', updatedAt: at(-9) },
  ];

  // ---------- Applications ----------
  const applications = [];
  const STATUSES = ['Applied', 'In Review', 'Assessment Sent', 'Interview Scheduled', 'Selected', 'Not Selected', 'Withdrawn'];
  const NEXT = {
    Applied: 'Awaiting update',
    'In Review': 'Shortlisting in progress',
    'Assessment Sent': 'Complete assessment by deadline',
    'Interview Scheduled': 'Attend interview',
    Selected: 'Review offer letter',
    'Not Selected': '–',
    Withdrawn: 'Application withdrawn',
  };
  const arjunApps = [
    ['job_003', 'Interview Scheduled', -4, 'manual'], ['job_006', 'In Review', -6, 'manual'], ['job_009', 'Assessment Sent', -8, 'manual'],
    ['job_013', 'Applied', -9, 'auto'], ['job_017', 'Not Selected', -11, 'manual'], ['job_020', 'Applied', -12, 'auto'],
    ['job_024', 'Withdrawn', -15, 'manual'], ['job_027', 'Interview Scheduled', -16, 'manual'], ['job_034', 'Applied', -18, 'auto'],
    ['job_038', 'Selected', -25, 'manual'], ['job_044', 'In Review', -2, 'auto'], ['job_048', 'Not Selected', -21, 'auto'],
  ];
  const addApp = (userId, jobId, status, daysAgo, via, resumeId) => {
    const job = jobs.find((j) => j.id === jobId);
    const id = `app_${pad(applications.length + 1)}`;
    const timeline = [{ status: 'Applied', at: at(daysAgo, 14, 5), note: via === 'auto' ? 'Auto applied using saved preferences' : 'Applied manually' }];
    const flow = ['In Review', 'Assessment Sent', 'Interview Scheduled', 'Selected'];
    const idx = flow.indexOf(status);
    if (idx >= 0) for (let k = 0; k <= idx; k++) timeline.push({ status: flow[k], at: at(daysAgo + k + 1, 10), note: '' });
    if (status === 'Not Selected' || status === 'Withdrawn') timeline.push({ status, at: at(daysAgo + 3, 10), note: '' });
    applications.push({ id, userId, jobId, companyId: job.companyId, resumeId, status, appliedVia: via, appliedAt: at(daysAgo, 14, 5), updatedAt: timeline[timeline.length - 1].at, nextStep: status === 'Interview Scheduled' ? `Interview on ${new Date(at(daysAgo + 5, 16)).toDateString()} at 04:00 PM` : status === 'Assessment Sent' ? `Complete by ${new Date(at(daysAgo + 10)).toDateString()}` : NEXT[status], matchScore: rint(78, 96), tailored: via === 'manual' && rnd() > 0.5, timeline, interviewEventId: null, notes: '' });
  };
  arjunApps.forEach(([j, s, d, v]) => addApp(ARJUN, j, s, d, v, 'res_001'));
  let ui = 2;
  while (applications.length < 25) {
    const u = `u_${pad(ui)}`;
    ui = ui >= 8 ? 2 : ui + 1;
    const rs = resumes.find((r) => r.userId === u);
    addApp(u, jobs[rint(0, 149)].id, pick(STATUSES), -rint(2, 30), pick(['manual', 'auto']), rs.id);
  }
  out.jobApplications = applications;

  // ---------- ATS analyses & JD matches ----------
  out.atsAnalysis = resumes.slice(0, 10).map((r, i) => ({
    id: `ats_${pad(i + 1)}`, resumeId: r.id, userId: r.userId, score: r.atsScore, grade: r.atsScore >= 80 ? 'Good Match' : r.atsScore >= 65 ? 'Fair' : 'Needs Work',
    breakdown: { keywords: rint(60, 95), formatting: rint(70, 98), structure: rint(65, 95), impact: rint(50, 90), length: rint(70, 100) },
    found: r.sections.skills.slice(0, 6), missing: ['Docker', 'System Design', 'AWS'].slice(0, rint(1, 3)),
    issues: ['Add quantified achievements to experience bullets', 'Include a links section (GitHub / LinkedIn)'], analyzedAt: r.updatedAt, source: 'mock',
  }));
  out.jobDescriptionMatches = [
    { id: 'jdm_001', userId: ARJUN, resumeId: 'res_001', jobId: 'job_003', jdTitle: jobs[2].title, matchScore: 86, breakdown: { skills: 90, experience: 78, responsibilities: 84, education: 100, keywords: 82 }, matched: ['Java', 'Spring Boot', 'SQL', 'REST APIs'], missing: ['Docker', 'Redis'], suggestions: ['Add the keyword "Docker" to Skills', 'Quantify the impact of the Expense Tracker API'], createdAt: at(-4), source: 'mock' },
    { id: 'jdm_002', userId: ARJUN, resumeId: 'res_001', jobId: 'job_001', jdTitle: jobs[0].title, matchScore: 79, breakdown: { skills: 82, experience: 70, responsibilities: 78, education: 100, keywords: 75 }, matched: ['Python', 'Data Structures', 'Git'], missing: ['Microservices', 'System Design'], suggestions: ['Mention testing practices', 'Highlight system design exposure'], createdAt: at(-8), source: 'mock' },
  ];

  // ---------- Chat ----------
  const sessions = [
    ['Tailor resume for Software Engineer', 0, 10.4], ['Interview questions for backend roles', 0, 9.3], ['Improve my ATS score', -1, 17], ['Skill plan for next 6 months', -1, 11],
    ['Review my cover letter', -2, 16], ['Software Engineer career roadmap', -5, 12], ['Find jobs matching my profile', -6, 15], ['Resume feedback and suggestions', -8, 10],
  ];
  out.chatSessions = sessions.map(([title, d, h], i) => ({ id: `cs_${pad(i + 1)}`, userId: ARJUN, title, pinned: i === 0, createdAt: at(d, Math.floor(h), Math.round((h % 1) * 60)), updatedAt: at(d, Math.floor(h), Math.round((h % 1) * 60) + 3) }));
  out.chatMessages = [
    { id: 'cm_001', sessionId: 'cs_001', role: 'user', content: 'Tailor my resume for a Software Engineer role at a product company.', attachments: [], createdAt: at(0, 10, 24), meta: null },
    { id: 'cm_002', sessionId: 'cs_001', role: 'assistant', content: "Here's how I'd tailor your resume for a Software Engineer role:\n\n1. **Lead with impact** – open your summary with CampusConnect (1,200+ users) and the 35% performance gain at Quest Global.\n2. **Add missing keywords** – Docker, System Design and CI/CD appear in most product-company postings.\n3. **Quantify bullets** – e.g. \"Reduced API latency from 1.8s to 300ms using caching\".\n\nWant me to rewrite your summary or run a job-description comparison?", attachments: [], createdAt: at(0, 10, 25), meta: { source: 'mock' } },
    { id: 'cm_003', sessionId: 'cs_002', role: 'user', content: 'Give me interview questions for backend roles.', attachments: [], createdAt: at(0, 9, 17), meta: null },
    { id: 'cm_004', sessionId: 'cs_002', role: 'assistant', content: 'Here are common backend interview questions:\n\n- Explain ACID properties and isolation levels.\n- How would you design a URL shortener?\n- REST vs GraphQL – when would you choose each?\n- How do you secure a REST API with JWT?\n\nStart a **Technical mock interview** from the AI Mock Interview page to practise answering them with feedback.', attachments: [], createdAt: at(0, 9, 18), meta: { source: 'mock' } },
    { id: 'cm_005', sessionId: 'cs_004', role: 'user', content: 'Make a skill plan for the next 6 months.', attachments: [], createdAt: at(-1, 11), meta: null },
    { id: 'cm_006', sessionId: 'cs_004', role: 'assistant', content: 'Based on your profile, your biggest gaps for Software Engineer roles are **System Design, Docker, AWS and TypeScript**.\n\n- **Month 1–2:** Docker + Git workflows, 40 DSA problems\n- **Month 3–4:** System design fundamentals, build a containerised REST API\n- **Month 5–6:** AWS Cloud Practitioner, 10 mock interviews\n\nI can add these to your preparation plan.', attachments: [], createdAt: at(-1, 11, 1), meta: { source: 'mock' } },
  ];

  // ---------- Interview questions / sessions / reports ----------
  const questions = buildQuestions();
  out.interviewQuestions = questions;
  const hrQ = questions.filter((q) => q.category === 'hr');
  const techQ = questions.filter((q) => q.category === 'technical');
  const roleQ = questions.filter((q) => q.category === 'role' && q.role === 'Software Engineer');
  const sessionsI = [];
  const reports = [];
  const gradeOf = (s) => (s >= 85 ? 'A (Excellent)' : s >= 70 ? 'B (Good)' : 'C (Needs Improvement)');
  const mkReport = ({ userId, role, type, mode, score, daysAgo, durMin, nQ = 12 }) => {
    const pool = type === 'general' ? hrQ : type === 'technical' ? [...techQ, ...hrQ.slice(0, 3)] : [...roleQ, ...techQ.slice(0, 6)];
    const qs = sample(pool, Math.min(nQ, pool.length));
    const sid = `is_${pad(sessionsI.length + 1)}`;
    const rid = `ir_${pad(reports.length + 1)}`;
    const per = qs.map((q, i) => {
      const s = Math.max(2, Math.min(10, Math.round((score / 10) + (rnd() * 4 - 2))));
      const status = s >= 7 ? 'Correct' : s >= 4 ? 'Partial' : 'Wrong';
      const dur = rint(45, 140);
      return {
        questionId: q.id, order: i + 1, text: q.question, category: q.category, score: s, status, durationSec: dur,
        transcript: `${q.sampleAnswer.split('. ')[0]}. I also have some experience related to this from my projects.`,
        suggestedAnswer: q.sampleAnswer,
        feedback: status === 'Correct' ? ['Good structure and a relevant project example.', 'Clearly expressed your interest and approach.'] : status === 'Partial' ? ['Covered the core idea but missed some detail.', 'Add a concrete example or metric.'] : ['Answer was off-topic or too brief.', 'Revisit this concept and practise a 60-second answer.'],
        improvements: ['Keep it concise (60–90 seconds).', 'End with a clear value statement.'],
      };
    });
    const correct = per.filter((p) => p.status === 'Correct').length;
    const partial = per.filter((p) => p.status === 'Partial').length;
    const wrong = per.length - correct - partial;
    const durSec = durMin * 60 + rint(0, 59);
    sessionsI.push({
      id: sid, userId, type, role, experience: '0 – 1 Year Experience', mode, status: 'completed',
      questions: qs.map((q) => ({ questionId: q.id, text: q.question, category: q.category })),
      answers: per.map((p) => ({ questionId: p.questionId, transcript: p.transcript, durationSec: p.durationSec, skipped: false })),
      currentIndex: qs.length, elapsedSec: durSec, startedAt: at(daysAgo, 16, 30), completedAt: at(daysAgo, 16, 30 + durMin), reportId: rid, source: 'mock',
    });
    reports.push({
      id: rid, userId, sessionId: sid, type, mode, role, experience: '0 – 1 Year Experience', overallScore: score, grade: gradeOf(score),
      durationSec: durSec, totalQuestions: per.length, correct, partial, wrong, questions: per,
      insights: { Communication: +(score / 10 + 0.3).toFixed(1), 'Role Understanding': +(score / 10 + 0.1).toFixed(1), 'Problem Solving': +(score / 10 - 0.2).toFixed(1), 'Technical Knowledge': +(score / 10 - 0.4).toFixed(1), Confidence: +(score / 10 + 0.5).toFixed(1) },
      strengths: ['Clear and structured delivery', 'Relevant project examples', 'Positive, confident tone'],
      improvements: ['Keep answers within 60–90 seconds', 'Add measurable impact to examples', 'End answers with a clear value statement'],
      nextSteps: ['Practise the weakest questions again', 'Review the AI suggested answers', 'Retake the interview in a week'],
      createdAt: at(daysAgo, 16, 30 + durMin), source: 'mock',
    });
  };
  const A = [
    [86, -1, 24, 'general', 'voice', 'Software Engineer'], [78, -5, 36, 'technical', 'voice', 'Software Engineer'], [68, -8, 22, 'general', 'voice', 'Product Designer (UX)'],
    [88, -12, 30, 'role', 'voice', 'UX Designer'], [72, -14, 20, 'general', 'voice', 'Frontend Developer'], [62, -17, 32, 'technical', 'voice', 'Software Engineer'], [84, -19, 25, 'general', 'voice', 'Product Designer (UX)'], [80, -23, 28, 'role', 'voice', 'Software Engineer'],
  ];
  A.forEach(([s, d, m, t, mo, r]) => mkReport({ userId: ARJUN, role: r, type: t, mode: mo, score: s, daysAgo: d, durMin: m }));
  for (let i = 0; i < 12; i++) {
    const u = `u_${pad(2 + (i % 7))}`;
    mkReport({ userId: u, role: profile(u).targetRole, type: pick(['general', 'technical', 'role']), mode: 'voice', score: rint(58, 92), daysAgo: -rint(2, 40), durMin: rint(18, 38) });
  }
  out.interviewSessions = sessionsI;
  out.interviewReports = reports;

  // ---------- Coding ----------
  const { problems, testCases } = buildCoding();
  out.codingProblems = problems;
  out.codingTestCases = testCases;
  const cSessions = [];
  const cSubs = [];
  const cReports = [];
  const mkCode = (userId, role, daysAgo, picks) => {
    const sid = `ct_${pad(cSessions.length + 1)}`;
    const rid = `cr_${pad(cReports.length + 1)}`;
    const probs = picks.map(([pid, passFrac]) => {
      const p = problems.find((x) => x.id === pid);
      const cases = testCases.filter((t) => t.problemId === pid);
      const passN = Math.round(passFrac * cases.length);
      const results = cases.map((t, i) => ({ testId: t.id, input: t.inputDisplay, expected: t.expected, actual: i < passN ? t.expected : null, passed: i < passN }));
      cSubs.push({ id: `csub_${pad(cSubs.length + 1, 4)}`, userId, sessionId: sid, problemId: pid, language: 'python', code: `${p.starterCode.python.split('"""')[0]}${p.solution.python.split('\n').slice(0).join('\n')}\n`, results, passedCount: passN, total: cases.length, executionMode: 'simulated', runtimeMs: rint(8, 60), submittedAt: at(daysAgo, 16, 40) });
      return { problemId: pid, title: p.title, difficulty: p.difficulty, language: 'python', status: passN === cases.length ? 'Correct' : passN > 0 ? 'Partially Correct' : 'Incorrect', passed: passN, total: cases.length, timeComplexity: p.solution.timeComplexity, spaceComplexity: p.solution.spaceComplexity };
    });
    const passed = probs.reduce((s, p) => s + p.passed, 0);
    const total = probs.reduce((s, p) => s + p.total, 0);
    const score = Math.round((passed / total) * 100);
    cSessions.push({ id: sid, userId, role, experience: '0 – 1 Year', problemIds: picks.map((p) => p[0]), status: 'completed', durationLimitMin: 60, startedAt: at(daysAgo, 15, 15), completedAt: at(daysAgo, 16, 15), reportId: rid, source: 'simulated' });
    cReports.push({
      id: rid, userId, sessionId: sid, role, experience: '0 – 1 Year', score, grade: gradeOf(score), durationSec: rint(25, 58) * 60, totalProblems: probs.length,
      correct: probs.filter((p) => p.status === 'Correct').length, partial: probs.filter((p) => p.status === 'Partially Correct').length, incorrect: probs.filter((p) => p.status === 'Incorrect').length,
      testCasesPassed: passed, testCasesTotal: total, problems: probs,
      evaluation: { 'Problem Solving': Math.min(100, score + 3), 'Code Quality': Math.max(40, score - 2), 'Efficiency & Optimization': Math.max(40, score - 2) },
      feedback: 'Good problem-solving and implementation. Review edge cases and add input validation to make solutions more robust.',
      nextSteps: ['Review detailed solutions', 'Practise similar problems', 'Retake the test'], executionMode: 'simulated', createdAt: at(daysAgo, 16, 15), source: 'mock',
    });
  };
  mkCode(ARJUN, 'Software Engineer', -1, [['cp_001', 1], ['cp_002', 0.8]]);
  mkCode(ARJUN, 'Software Engineer', -9, [['cp_006', 1], ['cp_011', 0.6], ['cp_012', 1]]);
  mkCode(ARJUN, 'Software Engineer', -15, [['cp_008', 1], ['cp_013', 0.75]]);
  mkCode(ARJUN, 'Frontend Developer', -22, [['cp_003', 1], ['cp_004', 1], ['cp_005', 0.8]]);
  for (let i = 0; i < 6; i++) mkCode(`u_${pad(2 + i)}`, profile(`u_${pad(2 + i)}`).targetRole, -rint(3, 35), [[`cp_${pad(rint(1, 30))}`, pick([1, 0.8, 0.6])], [`cp_${pad(rint(1, 30))}`, pick([1, 0.75, 0.5])]]);
  out.codingSessions = cSessions;
  out.codingSubmissions = cSubs;
  out.codingReports = cReports;

  // ---------- Learning resources ----------
  const RES = [
    ['Arrays – Complete Guide with Examples', 'DSA', 'Core CS', 'Beginner', 'YouTube', 'Pavan K.'], ['Top 50 DSA Interview Questions (PDF)', 'DSA', 'Core CS', 'Mid-level', 'PDF', 'Sneha R.'],
    ['System Design – Fundamentals', 'System Design', 'Architecture', 'Expert', 'Website', 'Arjun M.'], ['Time & Space Complexity – Cheat Sheet', 'DSA', 'Core CS', 'Beginner', 'Word (DOCX)', 'Karthik V.'],
    ['Operating Systems – Interview Notes', 'Core CS', 'Operating Systems', 'Mid-level', 'PDF', 'Priya S.'], ['DBMS – Interview Questions & Answers', 'Core CS', 'Database (SQL)', 'Mid-level', 'YouTube', 'Rahul H.'],
    ['Problem Solving – Practice Sheet', 'Problem Solving', 'Python', 'Beginner', 'PDF', 'Ananya G.'], ['Object-Oriented Programming (OOPs) – Interview Notes', 'Core CS', 'Java', 'Beginner', 'Website', 'Vikram N.'],
    ['Coding Practice – Top Platforms', 'Practice', 'ReactJS', 'Mid-level', 'Website', 'Pavan K.'], ['Mock Interview – Common Questions', 'Interview Prep', 'General', 'All Levels', 'PDF', 'Team'],
    ['SQL Joins Explained Visually', 'DBMS', 'Database (SQL)', 'Beginner', 'YouTube', 'Meera J.'], ['React Hooks Deep Dive', 'Frontend', 'ReactJS', 'Mid-level', 'YouTube', 'Neha P.'],
    ['Node.js REST API Crash Course', 'Backend', 'Node.js', 'Beginner', 'YouTube', 'Rahul M.'], ['Docker for Beginners', 'DevOps', 'Docker', 'Beginner', 'YouTube', 'Siddharth R.'],
    ['AWS Cloud Practitioner Study Guide', 'Cloud', 'AWS', 'Beginner', 'PDF', 'Team'], ['Java Collections Framework Cheat Sheet', 'Core CS', 'Java', 'Mid-level', 'PDF', 'Vikram N.'],
    ['Dynamic Programming Patterns', 'DSA', 'Core CS', 'Expert', 'Website', 'Sneha R.'], ['Graph Algorithms – BFS/DFS Walkthrough', 'DSA', 'Core CS', 'Mid-level', 'YouTube', 'Pavan K.'],
    ['Behavioural Interviews – STAR Method', 'Interview Prep', 'General', 'All Levels', 'Website', 'Team'], ['Resume Writing for Freshers', 'Career', 'General', 'Beginner', 'PDF', 'Divya S.'],
    ['HTTP & Networking Basics', 'Core CS', 'Computer Networks', 'Beginner', 'YouTube', 'Karthik V.'], ['TypeScript Handbook Summary', 'Frontend', 'TypeScript', 'Mid-level', 'Website', 'Neha P.'],
    ['Git & GitHub Workflow Guide', 'Tools', 'Git', 'Beginner', 'PDF', 'Priya S.'], ['Spring Boot Microservices Playlist', 'Backend', 'Java', 'Mid-level', 'YouTube', 'Ananya G.'],
    ['Python for Data Analysis', 'Data', 'Python', 'Beginner', 'YouTube', 'Meera J.'], ['Pandas Cheat Sheet', 'Data', 'Python', 'Beginner', 'PDF', 'Meera J.'],
    ['Machine Learning Interview Questions', 'Data', 'Python', 'Mid-level', 'PDF', 'Siddharth R.'], ['Figma for Beginners', 'Design', 'Figma', 'Beginner', 'YouTube', 'Divya S.'],
    ['UX Case Study Template', 'Design', 'Figma', 'Mid-level', 'Word (DOCX)', 'Neha P.'], ['Product Management 101', 'Product', 'General', 'Beginner', 'Website', 'Rahul M.'],
    ['Agile & Scrum Essentials', 'Product', 'General', 'Beginner', 'PDF', 'Team'], ['Linux Command Line Cheat Sheet', 'Tools', 'Linux', 'Beginner', 'PDF', 'Siddharth R.'],
    ['CI/CD with GitHub Actions', 'DevOps', 'CI/CD', 'Mid-level', 'YouTube', 'Vikram N.'], ['Kubernetes Basics', 'DevOps', 'Kubernetes', 'Mid-level', 'YouTube', 'Siddharth R.'],
    ['Low-Level Design – Parking Lot', 'System Design', 'Architecture', 'Mid-level', 'Website', 'Arjun M.'], ['Caching Strategies & Redis', 'System Design', 'Architecture', 'Mid-level', 'Website', 'Karthik V.'],
    ['Testing JavaScript Applications', 'Frontend', 'JavaScript', 'Mid-level', 'Website', 'Neha P.'], ['JavaScript Closures & Event Loop', 'Frontend', 'JavaScript', 'Beginner', 'YouTube', 'Rahul M.'],
    ['Aptitude & Reasoning Practice Set', 'Aptitude', 'General', 'Beginner', 'PDF', 'Team'], ['Communication Skills for Interviews', 'Interview Prep', 'General', 'All Levels', 'YouTube', 'Divya S.'],
    ['Competitive Programming Starter Kit', 'DSA', 'C++', 'Mid-level', 'Website', 'Vikram N.'], ['MongoDB Fundamentals', 'Backend', 'MongoDB', 'Beginner', 'YouTube', 'Rahul H.'],
    ['REST vs GraphQL', 'Backend', 'Node.js', 'Mid-level', 'Website', 'Pavan K.'], ['Cyber Security Basics for Developers', 'Security', 'General', 'Beginner', 'PDF', 'Team'],
    ['Android Development with Kotlin', 'Mobile', 'Kotlin', 'Beginner', 'YouTube', 'Priya S.'], ['Excel for Data Analysts', 'Data', 'Excel', 'Beginner', 'YouTube', 'Meera J.'],
    ['Tableau Dashboards Workshop', 'Data', 'Tableau', 'Mid-level', 'Website', 'Meera J.'], ['Remote Work & Collaboration Skills', 'Career', 'General', 'All Levels', 'Website', 'Team'],
    ['Negotiating Your First Offer', 'Career', 'General', 'All Levels', 'PDF', 'Divya S.'], ['Study Abroad & Jobs Abroad Guide', 'Career', 'General', 'All Levels', 'Website', 'Team'],
  ];
  const typeIcon = { YouTube: 'video', PDF: 'pdf', Website: 'web', 'Word (DOCX)': 'doc', Team: 'team' };
  out.learningResources = RES.map(([title, topicArea, technology, level, type, addedBy], i) => ({
    id: `lr_${pad(i + 1)}`, title, topicArea, technology, level, type, kind: typeIcon[type] || 'web', suitableFor: technology,
    url: type === 'YouTube' ? `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}` : `https://www.google.com/search?q=${encodeURIComponent(title)}`,
    addedBy, addedByUserId: null, addedAt: at(-i - 1), recommended: [0, 2, 6, 16, 18, 13, 14].includes(i), durationMin: rint(10, 120), description: `Curated ${level.toLowerCase()} material on ${title.toLowerCase()}.`, tags: [topicArea, technology],
  }));

  // ---------- Preparation plans ----------
  const rolePlan = (uid, role) => ({
    id: `pp_${uid.slice(2)}`, userId: uid, targetRole: role, experience: '0 – 1 Year', focusAreas: ['DSA', 'Problem Solving', 'Core CS'], basedOn: { resumeId: resumes.find((r) => r.userId === uid)?.id, reportIds: reports.filter((r) => r.userId === uid).slice(0, 3).map((r) => r.id) },
    generatedAt: at(-2), source: 'mock',
    weeks: [
      { week: 1, title: 'DSA foundations', goal: 'Revisit arrays, strings and hashing', topics: ['Arrays', 'Strings', 'Hash maps'], resourceIds: ['lr_001', 'lr_002', 'lr_004'] },
      { week: 2, title: 'Core CS – OS & DBMS', goal: 'Answer common OS/DBMS questions confidently', topics: ['Processes & threads', 'ACID', 'Indexes'], resourceIds: ['lr_005', 'lr_006'] },
      { week: 3, title: 'Problem solving & OOP', goal: 'Solve 15 medium problems; explain OOP pillars', topics: ['Recursion', 'DP basics', 'OOP'], resourceIds: ['lr_007', 'lr_008', 'lr_017'] },
      { week: 4, title: 'System design & mocks', goal: 'Complete 3 mock interviews and 1 code test', topics: ['System design basics', 'Caching', 'STAR answers'], resourceIds: ['lr_003', 'lr_010', 'lr_019'] },
    ],
  });
  out.preparationPlans = [rolePlan(ARJUN, 'Software Engineer'), rolePlan('u_002', 'Product Designer (UX)'), rolePlan('u_003', 'Frontend Developer')];

  // ---------- Mentors ----------
  const MENT = [
    ['Sneha Reddy', 'Software Engineer', 'Quest Global', 2, ['React', 'JavaScript', 'Frontend', 'System Design'], 'Software', 12, 4.9, 24, 'Available'],
    ['Karthik V.', 'Product Designer (UX)', 'Triangulum', 3, ['UX Design', 'Figma', 'Design Thinking', 'User Research'], 'Design', 18, 4.8, 17, 'This Week'],
    ['Divya S.', 'Frontend Developer', 'People Media Factory', 1.5, ['Angular', 'TypeScript', 'HTML', 'CSS'], 'Software', 10, 4.8, 13, 'Available'],
    ['Rahul M.', 'UI/UX Designer', 'Safenfit', 2, ['UX Design', 'Figma', 'UI Design', 'Prototyping'], 'Design', 9, 4.7, 11, 'This Week'],
    ['Neha P.', 'Software Engineer', 'Quest Global', 1, ['Python', 'Django', 'APIs', 'SQL'], 'Software', 8, 4.6, 9, 'Available'],
    ['Vishal K.', 'Software Engineer', 'People Media Factory', 1, ['Java', 'Spring Boot', 'Microservices'], 'Software', 6, 4.7, 7, 'Available'],
  ];
  const MN = ['Aditya Verma', 'Ishita Bansal', 'Manoj Pillai', 'Shruti Desai', 'Nikhil Joshi', 'Pooja Menon', 'Harsh Vardhan', 'Tanvi Kulkarni', 'Rohan Das', 'Lavanya Krishnan', 'Yash Agarwal', 'Sana Qureshi', 'Gautam Rao', 'Bhavna Shah', 'Akash Mishra', 'Kavya Nambiar', 'Varun Chopra', 'Sowmya Ramesh', 'Abhishek Tiwari', 'Nandini Bose', 'Omkar Patil', 'Swati Kapoor', 'Tarun Bhatia', 'Mohit Saxena'];
  const ROLES = [['Backend Engineer', ['Node.js', 'PostgreSQL', 'System Design'], 'Software'], ['Data Scientist', ['Python', 'Machine Learning', 'SQL'], 'Data'], ['DevOps Engineer', ['AWS', 'Docker', 'Kubernetes'], 'Cloud'], ['Product Manager', ['Product Strategy', 'Roadmapping', 'Analytics'], 'Product'], ['Data Analyst', ['SQL', 'Tableau', 'Excel'], 'Data'], ['QA Engineer', ['Selenium', 'Test Automation', 'Agile'], 'Software'], ['Full Stack Developer', ['React', 'Node.js', 'MongoDB'], 'Software'], ['Android Developer', ['Kotlin', 'Android', 'Flutter'], 'Mobile']];
  const mentors = MENT.map(([name, role, company, yrs, tech, industry, mentees, rating, reviews, avail], i) => ({ id: `m_${pad(i + 1)}`, userId: null, name, role, company, yearsExperience: yrs, expertise: tech.slice(0, 2), technologies: tech, industry, mentees, rating, reviews, availability: avail, bio: `${name} helps freshers crack ${role} interviews and plan their first 100 days. Hired via Career Accelerator.`, hiredVia: true, avatarColor: ['#7C3AED', '#0EA5E9', '#DB2777', '#059669', '#D97706', '#4338CA'][i % 6], languages: ['English', 'Hindi'], joinedAt: at(-200 + i * 7) }));
  MN.forEach((name, i) => {
    const [role, tech, industry] = ROLES[i % ROLES.length];
    const c = pick(companies);
    mentors.push({ id: `m_${pad(mentors.length + 1)}`, userId: null, name, role, company: c.name, yearsExperience: rint(1, 8), expertise: tech.slice(0, 2), technologies: tech, industry, mentees: rint(2, 25), rating: +(4.3 + rnd() * 0.7).toFixed(1), reviews: rint(3, 40), availability: pick(['Available', 'Available', 'This Week', 'Busy']), bio: `${name} is a ${role} at ${c.name} who enjoys guiding early-career professionals on ${tech[0]} and career strategy.`, hiredVia: rnd() > 0.5, avatarColor: ['#7C3AED', '#0EA5E9', '#DB2777', '#059669', '#D97706', '#4338CA'][i % 6], languages: ['English'], joinedAt: at(-rint(30, 300)) });
  });
  out.mentors = mentors;

  out.mentorRequests = [
    { id: 'mr_001', requesterUserId: 'u_002', requesterName: 'Divya S.', requesterHeadline: 'Frontend Developer · Fresher', recipientUserId: ARJUN, mentorId: null, message: 'Hi Arjun, could you guide me on frontend interviews?', status: 'pending', createdAt: at(-1, 9) },
    { id: 'mr_002', requesterUserId: 'u_003', requesterName: 'Rahul M.', requesterHeadline: 'UI/UX Designer · 0–1 Year', recipientUserId: ARJUN, mentorId: null, message: 'I would love some portfolio feedback.', status: 'pending', createdAt: at(-1, 14) },
    { id: 'mr_003', requesterUserId: 'u_004', requesterName: 'Neha P.', requesterHeadline: 'Software Engineer · Fresher', recipientUserId: ARJUN, mentorId: null, message: 'Can you help me prepare for DSA rounds?', status: 'pending', createdAt: at(-2, 11) },
    { id: 'mr_004', requesterUserId: ARJUN, requesterName: 'Arjun Reddy', requesterHeadline: 'B.Tech (CSE) · Fresher', recipientUserId: null, mentorId: 'm_001', message: 'Hi Sneha, I am preparing for frontend/full-stack roles and would appreciate your guidance.', status: 'accepted', createdAt: at(-10, 10), respondedAt: at(-9, 10) },
    { id: 'mr_005', requesterUserId: 'u_005', requesterName: 'Vishal Kumar', requesterHeadline: 'Software Engineer · Fresher', recipientUserId: null, mentorId: 'm_003', message: 'Looking for guidance on Angular roles.', status: 'pending', createdAt: at(-3, 10) },
  ];
  out.mentorApplications = [
    { id: 'ma_001', userId: 'u_006', currentRole: 'Software Engineer', company: 'Infosys', yearsExperience: '1 – 2', domain: 'Software', crackedInterview: true, outcome: 'Placed', willingToSupport: true, commitHours: true, areas: ['Technical Skills', 'Interview Preparation'], days: ['Sat', 'Sun'], time: 'Evening (6–9 PM)', eligibility: { eligible: true, reasons: ['Placed via platform', 'Committed to mentoring availability'] }, status: 'approved', createdAt: at(-30) },
    { id: 'ma_002', userId: 'u_008', currentRole: 'Data Analyst', company: 'Deloitte', yearsExperience: '0 – 1', domain: 'Data', crackedInterview: true, outcome: 'Placed', willingToSupport: true, commitHours: false, areas: ['Career Guidance'], days: ['Sun'], time: 'Morning (8–11 AM)', eligibility: { eligible: false, reasons: ['Cannot commit at least 1–2 hours per week'] }, status: 'rejected', createdAt: at(-20) },
  ];

  // ---------- Community ----------
  const POSTS = [
    ['Sneha Reddy', 'Software Engineer', 'Quest Global', 'Interview Experience', 'My Interview Experience – Frontend Developer (ReactJS)', 'I recently cracked the Frontend Developer role at Quest Global with the help of AI Career Accelerator. Round 1 was an online test on JavaScript and React fundamentals, round 2 a live coding session on state management and round 3 an HR conversation. Sharing my preparation approach, key interview questions and tips that really worked for me.', ['ReactJS', 'Frontend', 'Interview Tips', 'Freshers'], 76, 1248],
    ['Karthik V.', 'Product Designer (UX)', 'Triangulum', 'Interview Experience', 'UX Design Interview – Questions, Tasks & What They Look For', 'Sharing my recent interview experience for a UX Designer role, including the design task, key questions and how I prepared using the platform. They cared about process more than pixels — walk them through your research, constraints and trade-offs.', ['UX Design', 'Design Thinking', 'Portfolio', 'Interview Questions'], 58, 920],
    ['Vishal K.', 'Software Engineer', 'People Media Factory', 'Success Stories', 'From Fresher to Hired: My 30-Day Preparation Plan', 'I followed a strict 30-day plan: 2 hours DSA daily, 1 mock interview every 3 days, and weekly resume refinements using the ATS score tool. Here is the breakdown and what I would do differently.', ['Success Story', 'Preparation', 'DSA'], 124, 3402],
    ['Divya S.', 'Frontend Developer', 'People Media Factory', 'Preparation Tips', 'How I Raised My ATS Score from 58 to 85', 'Add the exact keywords from the JD, quantify every bullet, and keep formatting simple. Here is my before/after resume and the changes that mattered most.', ['ATS', 'Resume', 'Tips'], 91, 2210],
    ['Neha P.', 'Software Engineer', 'Quest Global', 'Technology', 'Understanding the JavaScript Event Loop for Interviews', 'The event loop comes up in almost every frontend interview. This post explains the call stack, task queue and microtasks with simple examples you can reproduce in the console.', ['JavaScript', 'Frontend', 'Concepts'], 64, 1560],
    ['Rahul M.', 'UI/UX Designer', 'Safenfit', 'Career Growth', 'Building a Portfolio That Gets Callbacks', 'Three case studies beat ten screenshots. Show the problem, your role, the process and measurable outcomes. Keep it scannable for recruiters with 30 seconds.', ['Portfolio', 'Design', 'Career Growth'], 47, 880],
  ];
  const CATS = ['Interview Experience', 'Preparation Tips', 'Technology', 'Career Growth', 'Success Stories'];
  const TOPICS = [['Cracking the Amazon Online Assessment', 'Interview Experience'], ['Top 10 SQL Queries Asked in Interviews', 'Technology'], ['How I Managed Placement Season Stress', 'Career Growth'], ['Docker in 30 Minutes for Freshers', 'Technology'], ['My Journey into Data Analytics', 'Success Stories'], ['STAR Method – Worked Examples', 'Preparation Tips'], ['What TCS NQT Really Tests', 'Interview Experience'], ['Negotiating Your First Offer', 'Career Growth'], ['Build These 3 Projects Before Interviews', 'Preparation Tips'], ['React vs Angular for Freshers', 'Technology'], ['Landing a Job Abroad as a Fresher', 'Success Stories'], ['System Design for Beginners – A Roadmap', 'Technology'], ['Group Discussion Do and Don\'t', 'Preparation Tips'], ['From Backlogs to a Product Company', 'Success Stories'], ['Cold Emailing Alumni That Works', 'Career Growth'], ['Python Tricks for Coding Rounds', 'Technology'], ['Behavioural Round: Mistakes to Avoid', 'Interview Experience'], ['A Day in the Life of a Junior Developer', 'Career Growth'], ['Open Source for Beginners', 'Career Growth'], ['Mock Interview Lessons After 20 Attempts', 'Success Stories'], ['Cloud Certifications Worth Your Time', 'Technology'], ['How to Prepare for the HR Round', 'Preparation Tips'], ['Interviewing at a Startup vs MNC', 'Interview Experience'], ['Understanding Time Complexity Visually', 'Preparation Tips']];
  const posts = POSTS.map(([name, role, company, category, title, body, tags, likes, views], i) => ({
    id: `post_${pad(i + 1)}`, authorUserId: null, authorName: name, authorRole: role, authorCompany: company, authorIsMentor: true, authorColor: ['#7C3AED', '#0EA5E9', '#DB2777', '#059669', '#D97706', '#4338CA'][i % 6], mentorId: mentors.find((m) => m.name.startsWith(name.split(' ')[0]))?.id || null,
    category, title, body, tags, baseLikes: likes, likedBy: i === 0 ? ['u_002'] : [], bookmarkedBy: i === 1 ? [ARJUN] : [], shares: rint(2, 30), views, createdAt: at(0, 7 - i, 0), updatedAt: at(0, 7 - i, 0),
  }));
  TOPICS.forEach(([title, category], i) => {
    const author = pick(mentors);
    posts.push({ id: `post_${pad(posts.length + 1)}`, authorUserId: null, authorName: author.name, authorRole: author.role, authorCompany: author.company, authorIsMentor: true, authorColor: author.avatarColor, mentorId: author.id, category, title, body: `${title}. In this post I share what worked, what did not, and a short checklist you can follow this week. Feel free to ask questions in the comments — happy to help fellow students on their journey from campus to career.`, tags: sample(['Freshers', 'Interview Tips', 'Careers', 'Preparation', 'Skills', 'Mentorship', 'Resume'], 3), baseLikes: rint(8, 90), likedBy: [], bookmarkedBy: [], shares: rint(0, 15), views: rint(150, 2500), createdAt: at(-rint(1, 40), rint(8, 20)), updatedAt: at(-rint(1, 40)) });
  });
  posts.push({ id: `post_${pad(posts.length + 1)}`, authorUserId: ARJUN, authorName: 'Arjun Reddy', authorRole: 'B.Tech (CSE)', authorCompany: 'JNTU Hyderabad', authorIsMentor: false, authorColor: '#6C47EA', mentorId: null, category: 'Preparation Tips', title: 'How I Prepare for DSA Rounds in 45 Minutes a Day', body: 'A small daily routine beats weekend cramming: 15 minutes of review, 25 minutes of one problem, 5 minutes to write notes. Sharing my template.', tags: ['DSA', 'Freshers'], baseLikes: 12, likedBy: [], bookmarkedBy: [], shares: 2, views: 210, createdAt: at(-3, 20), updatedAt: at(-3, 20) });
  out.communityPosts = posts;
  const CM = ['Very helpful, thank you for sharing!', 'Could you share the resources you used for DSA?', 'Congratulations! This is inspiring.', 'Great tips — the STAR method really works.', 'How long did the whole process take?', 'Bookmarked. Will try this plan from tomorrow.'];
  const comments = [];
  posts.forEach((p, i) => {
    const n = i < 6 ? rint(3, 4) : rint(1, 3);
    for (let k = 0; k < n; k++) {
      const u = users[rint(1, 9)];
      comments.push({ id: `cmt_${pad(comments.length + 1)}`, postId: p.id, userId: u.id, authorName: u.name, authorColor: u.avatarColor, content: pick(CM), parentId: null, createdAt: at(-rint(0, 5), rint(8, 22)) });
    }
  });
  out.comments = comments;

  // ---------- Calendar ----------
  const mon = monday(0);
  const EV = [
    ['Technical Interview', 'Delta Capita', 1, 9, 0, 60, 'interview', 'job_003'], ['HR Interview', 'Revolut', 0, 10, 0, 30, 'interview', 'job_006'], ['Technical Round 1', 'Infosys', 2, 10, 0, 60, 'interview', 'job_027'],
    ['Project Discussion', 'Revolut', 2, 12, 0, 60, 'interview', null], ['Design Interview', 'Tata Consultancy Services', 3, 10, 30, 60, 'interview', null], ['Final Interview', 'Infosys', 3, 14, 30, 60, 'interview', null],
    ['HR Round', 'Capgemini', 4, 9, 0, 60, 'interview', null], ['HR Discussion', 'Delta Capita', 4, 16, 0, 30, 'interview', null], ['Technical Interview', 'Microsoft', 0, 13, 0, 60, 'interview', null],
    ['Mentoring session with Sneha', 'Mentor', 5, 11, 0, 45, 'mentoring', null], ['Resume review reminder', '', 1, 18, 0, 15, 'reminder', null], ['Mock interview practice', '', 2, 17, 0, 45, 'other', null],
    ['Online assessment – Cognizant', 'Cognizant', 6, 10, 0, 90, 'interview', null], ['Campus placement briefing', 'College', 7, 11, 0, 60, 'meeting', null], ['Coding test practice block', '', 8, 19, 0, 60, 'other', null],
    ['Offer discussion – Wipro', 'Wipro', 9, 15, 0, 30, 'meeting', null], ['Career coach follow-up', '', 10, 17, 30, 30, 'reminder', null], ['Group discussion round', 'Accenture', -3, 11, 0, 60, 'interview', null],
    ['Mentor Q&A – Frontend', 'Mentor', -6, 18, 0, 60, 'mentoring', null], ['Resume workshop', 'College', -9, 14, 0, 90, 'meeting', null],
  ];
  out.calendarEvents = EV.map(([title, company, d, h, m, dur, type, jobId], i) => {
    const start = at(mon + d, h, m);
    const end = new Date(new Date(start).getTime() + dur * 60000).toISOString();
    return { id: `ev_${pad(i + 1)}`, userId: ARJUN, title, company, type, jobId, applicationId: jobId ? applications.find((a) => a.jobId === jobId && a.userId === ARJUN)?.id || null : null, start, end, location: type === 'interview' ? 'Google Meet' : 'Online', link: type === 'interview' ? 'https://meet.google.com/abc-defg-hij' : '', notes: '', reminderMinutes: 30, source: i % 3 === 0 ? 'outlook' : i % 3 === 1 ? 'gmail' : 'app', status: 'scheduled', createdAt: at(-7) };
  });

  // ---------- Notifications / activity ----------
  const NT = [
    ['interview', 'Interview scheduled', 'Technical Interview with Delta Capita is scheduled for tomorrow at 9:00 AM.', '/calendar'], ['application', 'Application viewed', 'Revolut viewed your application for Software Engineer.', '/applications'],
    ['job', 'New job matches', '12 new high-match jobs were found for your profile.', '/jobs'], ['mentor', 'Mentor request', 'Divya S. sent you a mentorship request.', '/community'],
    ['resume', 'Resume score updated', 'Your ATS resume score is now 82/100.', '/resume-builder'], ['assessment', 'Assessment sent', 'Complete the online assessment for Senior Product Designer by Friday.', '/applications'],
    ['interview', 'Interview reminder', 'HR Interview with Revolut starts in 30 minutes.', '/calendar'], ['community', 'Post liked', 'Sneha Reddy and 12 others liked your post.', '/community'],
    ['system', 'Weekly application limit', 'You have used 20 of 20 applications this week.', '/applications'], ['mentor', 'Request accepted', 'Sneha Reddy accepted your mentorship request.', '/community'],
  ];
  out.notifications = Array.from({ length: 30 }, (_, i) => {
    const [type, title, message, link] = NT[i % NT.length];
    return { id: `nt_${pad(i + 1)}`, userId: ARJUN, type, title, message, link, read: i >= 3 && i % 4 !== 0, createdAt: at(-Math.floor(i / 3), 18 - (i % 9)) };
  });
  out.recentActivities = [
    { id: 'ra_001', userId: ARJUN, type: 'application', title: 'Application submitted', subtitle: `${jobs[2].title} – ${co(jobs[2].companyId).name}`, at: at(0, 14, 15), link: '/applications' },
    { id: 'ra_002', userId: ARJUN, type: 'interview', title: 'Interview scheduled', subtitle: 'Software Engineer – Revolut', at: at(-1, 16, 30), link: '/calendar' },
    { id: 'ra_003', userId: ARJUN, type: 'resume', title: 'Resume updated', subtitle: 'Software Developer Resume v3', at: at(-1, 11, 20), link: '/resume-builder' },
    { id: 'ra_004', userId: ARJUN, type: 'job', title: 'New job matches found', subtitle: '12 high match jobs for you', at: at(-1, 9, 5), link: '/jobs' },
    { id: 'ra_005', userId: ARJUN, type: 'interview', title: 'Completed mock interview', subtitle: 'Software Engineer – General (86%)', at: at(-1, 17, 0), link: '/reports/interview/ir_001' },
  ];

  // ---------- Settings ----------
  out.settings = users.filter((u) => u.role === 'student').map((u, i) => ({
    id: `st_${pad(i + 1)}`, userId: u.id, theme: 'light', language: 'English', timezone: 'Asia/Kolkata',
    notifications: { email: true, push: true, interviewReminders: true, jobAlerts: true, mentorRequests: true, communityActivity: i === 0 ? false : true, weeklyDigest: true },
    privacy: { profileVisibility: 'mentors', showInCommunity: true },
    calendarSync: { outlook: { connected: i === 0, lastSync: i === 0 ? at(0, 8) : null, account: i === 0 ? 'arjun.reddy@outlook.com' : '' }, gmail: { connected: i === 0, lastSync: i === 0 ? at(0, 8) : null, account: i === 0 ? 'arjun.reddy@gmail.com' : '' } },
    ai: { mode: 'auto' },
  }));
  void skills; void careerRoadmaps; void initials;
  return out;
}
