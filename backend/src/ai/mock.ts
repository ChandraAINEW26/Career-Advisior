// Deterministic "mock mode" AI engine. No network, no randomness: same input → same output.
import { repo } from '../repositories/index.js';
import { avg, clamp, hashString, round, uniq } from '../utils.js';
import { bulletsOf, findSkills, hasTerm, resumeText, sentences, wordCount } from './text.js';

// ---------- Skill gap ----------
export async function roleRoadmap(role: string): Promise<any> {
  const maps = await repo('careerRoadmaps').all();
  const r = role.toLowerCase();
  return (
    maps.find((m: any) => m.role.toLowerCase() === r) ||
    maps.find((m: any) => r.includes(m.role.toLowerCase()) || m.role.toLowerCase().includes(r)) ||
    maps.find((m: any) => m.role === 'Software Engineer')
  );
}
export async function skillGap(userSkills: string[], role: string) {
  const rm = await roleRoadmap(role);
  const have = new Set(userSkills.map((s) => s.toLowerCase()));
  const matched = rm.requiredSkills.filter((s: any) => have.has(s.name.toLowerCase()));
  const missing = rm.requiredSkills.filter((s: any) => !have.has(s.name.toLowerCase()));
  const weight = (i: string) => (i === 'high' ? 3 : i === 'medium' ? 2 : 1);
  const total = rm.requiredSkills.reduce((s: number, x: any) => s + weight(x.importance), 0);
  const got = matched.reduce((s: number, x: any) => s + weight(x.importance), 0);
  return { role: rm.role, readiness: Math.round((got / total) * 100), matched: matched.map((s: any) => s.name), missing, roadmap: rm };
}

// ---------- ATS scoring ----------
export interface AtsResult {
  score: number; grade: string; target: number;
  breakdown: { keywords: number; completeness: number; impact: number; formatting: number; readability: number };
  found: string[]; missing: string[]; issues: string[]; suggestions: { text: string; impact: number }[];
}
export async function scoreResume(sections: any, targetRole: string, jdText?: string): Promise<AtsResult> {
  const text = resumeText(sections);
  let required: string[];
  if (jdText) required = await findSkills(jdText);
  else required = (await roleRoadmap(targetRole)).requiredSkills.map((s: any) => s.name);
  if (!required.length) required = (await roleRoadmap(targetRole)).requiredSkills.map((s: any) => s.name);
  const inResume = new Set(await findSkills(text));
  const found = required.filter((s) => inResume.has(s));
  const missing = required.filter((s) => !inResume.has(s));
  const kwPct = found.length / required.length;

  const p = sections?.personal || {};
  const sum = sections?.summary || '';
  const comp = [
    [p.fullName && p.email && p.phone && p.location, 4], [wordCount(sum) >= 20, 4], [(sections?.education || []).length > 0, 4],
    [(sections?.skills || []).length >= 6, 4], [(sections?.experience || []).length + (sections?.internships || []).length > 0, 4],
    [(sections?.projects || []).length > 0, 3], [(sections?.certifications || []).length > 0, 1.5], [p.linkedin || p.github || p.portfolio, 1.5],
  ] as [any, number][];
  const completeness = comp.reduce((s, [ok, w]) => s + (ok ? w : 0), 0) / 26;

  const bullets = bulletsOf(sections);
  const quant = bullets.filter((b) => /\d/.test(b)).length;
  const impact = bullets.length ? Math.min(1, (quant / bullets.length) * 1.4 + (/\d/.test(sum) ? 0.2 : 0)) : 0.1;

  const sw = wordCount(sum);
  const formatting = ((sw >= 30 && sw <= 90 ? 5 : sw > 0 ? 2.5 : 0) + (bullets.length >= 4 ? 3 : bullets.length ? 1.5 : 0) + ((sections?.skills || []).length ? 2 : 0)) / 10;
  const sents = sentences(text.replace(/\n/g, '. '));
  const avgLen = avg(sents.map(wordCount));
  const readability = ((avgLen > 0 && avgLen <= 22 ? 6 : 3) + (/\b(I|my)\b/.test(sum) ? 1 : 4)) / 10;

  const total = kwPct * 40 + completeness * 25 + impact * 15 + formatting * 10 + readability * 10;
  const score = clamp(Math.round(total), 0, 100);
  const issues: string[] = [];
  if (quant < Math.ceil(bullets.length / 2)) issues.push('Quantify more achievements (numbers, %, scale) in bullets');
  if (sw < 30) issues.push('Professional summary is missing or too short (aim for 40–80 words)');
  if (sw > 90) issues.push('Professional summary is too long — keep it under 90 words');
  if (!(p.linkedin || p.github || p.portfolio)) issues.push('Add LinkedIn / GitHub / portfolio links');
  if (!(sections?.certifications || []).length) issues.push('Add relevant certifications to strengthen credibility');
  if ((sections?.skills || []).length < 6) issues.push('List at least 6 relevant technical skills');
  const suggestions = [
    ...missing.slice(0, 4).map((k, i) => ({ text: `Add the keyword "${k}" in Work Experience or Skills`, impact: Math.max(2, 5 - i) })),
    ...(quant < bullets.length ? [{ text: 'Highlight a measurable impact (e.g. "increased user adoption by 40%")', impact: 3 }] : []),
    ...(sw < 30 ? [{ text: 'Write a 40–80 word professional summary tailored to the role', impact: 4 }] : []),
  ];
  return {
    score, target: Math.min(98, Math.max(score + 8, 90)), grade: score >= 80 ? 'Good Match' : score >= 65 ? 'Fair' : 'Needs Work',
    breakdown: { keywords: Math.round(kwPct * 100), completeness: Math.round(completeness * 100), impact: Math.round(impact * 100), formatting: Math.round(formatting * 100), readability: Math.round(readability * 100) },
    found, missing, issues, suggestions,
  };
}

// ---------- JD comparison ----------
export async function compareWithJd(sections: any, jdText: string, role = '') {
  const text = resumeText(sections);
  const jdSkills = await findSkills(jdText);
  const have = new Set(await findSkills(text));
  const matched = jdSkills.filter((s) => have.has(s));
  const missing = jdSkills.filter((s) => !have.has(s));
  const skillsPct = jdSkills.length ? matched.length / jdSkills.length : 0.5;
  const jdTokens = uniq((jdText.toLowerCase().match(/[a-z]{5,}/g) || []));
  const resTokens = new Set(text.toLowerCase().match(/[a-z]{5,}/g) || []);
  const overlap = jdTokens.length ? jdTokens.filter((t) => resTokens.has(t)).length / jdTokens.length : 0;
  const yearsAsk = Number((jdText.match(/(\d+)\+?\s*(?:years|yrs)/i) || [])[1] || 0);
  const experience = yearsAsk <= 1 ? 0.85 : yearsAsk <= 3 ? 0.65 : 0.45;
  const degree = /b\.?tech|bachelor|b\.?e\b|degree|engineering/i.test(jdText) ? ((sections?.education || []).some((e: any) => /tech|bachelor|b\.?e|bsc|msc|m\.?tech/i.test(e.degree || '')) ? 1 : 0.6) : 0.9;
  const responsibilities = clamp(overlap * 1.6 + 0.2, 0, 1);
  const kwTotal = jdSkills.length ? skillsPct : overlap;
  const breakdown = {
    skills: Math.round(clamp(skillsPct * 100 + 4, 0, 100)), experience: Math.round(experience * 100), responsibilities: Math.round(responsibilities * 100),
    education: Math.round(degree * 100), keywords: Math.round(clamp(kwTotal * 100, 0, 100)),
  };
  const overall = Math.round(breakdown.skills * 0.35 + breakdown.experience * 0.15 + breakdown.responsibilities * 0.2 + breakdown.education * 0.1 + breakdown.keywords * 0.2);
  const label = overall >= 85 ? 'High Match' : overall >= 65 ? 'Good Match' : 'Low Match';
  const suggestions = [
    ...missing.slice(0, 4).map((k, i) => ({ text: `Add the keyword "${k}" in Work Experience or Skills`, impact: Math.max(2, 5 - i), keyword: k })),
    { text: 'Highlight a measurable impact (e.g., "increased user adoption by 40%")', impact: 3, keyword: null },
    { text: 'Mirror the JD\'s responsibility language in your top 3 bullets', impact: 2, keyword: null },
  ];
  void role;
  return { matchScore: overall, label, breakdown, matched, missing, suggestions };
}

// ---------- Resume content generation ----------
export function generateSummary(profile: any, role: string, sections?: any): string {
  const listed: string[] = sections?.skills?.length ? sections.skills : (profile?.skills || []).slice().sort((a: any, b: any) => b.level - a.level).map((s: any) => s.name);
  const top = listed.slice(0, 5);
  const proj = (sections?.projects?.length ? sections.projects : profile?.projects || [])[0];
  const job = sections?.experience?.[0] || profile?.internships?.[0];
  const edu = sections?.education?.[0]?.degree || [profile?.degree || 'B.Tech', profile?.branch?.split(' (')[0]].filter(Boolean).join(' ');
  const status = Number(profile?.graduationYear) <= new Date().getFullYear() ? 'graduate' : 'student';
  return [
    `${edu} ${status} targeting ${role} roles${top.length ? `, skilled in ${top.join(', ')}` : ''}.`,
    proj?.name && `Built ${proj.name.split('–')[0].trim()}${proj.description ? `: ${proj.description.split(/(?<=\.)\s/)[0].replace(/\.$/, '')}` : ''}.`,
    job?.company && `Gained industry experience as ${job.title || job.role || 'a team member'} at ${job.company}.`,
    top.length || proj ? 'Looking to apply these skills to real products while learning from an experienced team.' : 'Add your skills and a project below, then generate again for a stronger summary.',
  ].filter(Boolean).join(' ');
}
export function reviewResume(sections: any, role: string, ats: AtsResult) {
  const where = (t: string) => (/summary/i.test(t) ? 'Professional summary' : /certif/i.test(t) ? 'Certifications' : /LinkedIn|GitHub/i.test(t) ? 'Personal details' : /skill/i.test(t) ? 'Key skills' : 'Work experience');
  const bullets = bulletsOf(sections);
  const vague = bullets.find((b) => !/\d/.test(b));
  const fixes = [
    ...(!bullets.length ? [{ section: 'Work experience', problem: 'There is no experience or project description to assess.', fix: 'Add at least two projects or internships, each with what you built, the tools used and the result.' }] : []),
    ...(ats.missing.length ? [{ section: 'Key skills', problem: `Common ${role} requirements not found: ${ats.missing.slice(0, 5).join(', ')}.`, fix: 'Add the ones you have genuinely used, and show each in a project. Learn the rest from Learning & Upskilling.' }] : []),
    ...(vague ? [{ section: 'Work experience', problem: `No measurable result: "${vague.slice(0, 90)}"`, fix: 'State the outcome: users served, time saved, accuracy or load time before and after.' }] : []),
    ...ats.issues.filter((i) => !/^Quantify/.test(i)).map((i) => ({ section: where(i), problem: i, fix: 'Update this section, save, and check your ATS score again.' })),
  ].slice(0, 6);
  const strengths = [ats.found.length ? `Shows relevant skills: ${ats.found.slice(0, 5).join(', ')}` : '', ats.breakdown.completeness >= 80 ? 'All the main sections are filled in' : '', ats.breakdown.impact >= 60 ? 'Uses numbers to show results' : '', ats.breakdown.readability >= 80 ? 'Easy to read' : ''].filter(Boolean);
  return { verdict: `Scores ${ats.score}/100 for ${role} (${ats.grade}).`, strengths, fixes };
}
export function skillGuide(skill: string, role: string, questions: string[]) {
  return {
    why: `${skill} is on the ${role} requirements list used for your readiness score.`,
    steps: [
      { title: 'Learn the basics', detail: `Work through one beginner course or the official ${skill} getting-started guide, and take notes in your own words.`, hours: 6 },
      { title: 'Practise in small pieces', detail: `Do 5–10 short ${skill} exercises without copying a solution.`, hours: 6 },
      { title: 'Use it in a project', detail: 'Add it to something you have already built, so you can explain why you chose it.', hours: 10 },
      { title: 'Prepare to talk about it', detail: `Explain ${skill} aloud in 60 seconds, then take a technical mock interview.`, hours: 2 },
    ],
    project: `Extend one of your existing projects with ${skill}, publish it on GitHub, and describe what changed in the README.`,
    questions: questions.length ? questions : [`What is ${skill} and when would you use it?`, `Describe something you built with ${skill}.`, `What are the limits or trade-offs of ${skill}?`],
  };
}
const CERTS: [RegExp, [string, string, string][]][] = [
  [/data (analyst|scientist)/i, [['Google Data Analytics Certificate', 'Google / Coursera', 'Beginner'], ['Microsoft Power BI Data Analyst (PL-300)', 'Microsoft', 'Intermediate'], ['IBM Data Science Professional Certificate', 'IBM / Coursera', 'Beginner']]],
  [/devops|cloud/i, [['AWS Cloud Practitioner', 'Amazon Web Services', 'Beginner'], ['Terraform Associate', 'HashiCorp', 'Intermediate'], ['Certified Kubernetes Administrator', 'CNCF', 'Advanced']]],
  [/ui|ux|design/i, [['Google UX Design Certificate', 'Google / Coursera', 'Beginner'], ['UX Certification', 'Nielsen Norman Group', 'Intermediate'], ['Interaction Design courses', 'Interaction Design Foundation', 'Beginner']]],
  [/product manager/i, [['Professional Scrum Product Owner I', 'Scrum.org', 'Intermediate'], ['Google Project Management Certificate', 'Google / Coursera', 'Beginner'], ['Google Analytics Certification', 'Google', 'Beginner']]],
  [/qa|test/i, [['ISTQB Certified Tester Foundation Level', 'ISTQB', 'Beginner'], ['Professional Scrum Master I', 'Scrum.org', 'Intermediate'], ['AWS Cloud Practitioner', 'Amazon Web Services', 'Beginner']]],
  [/front/i, [['Meta Front-End Developer Certificate', 'Meta / Coursera', 'Beginner'], ['Responsive Web Design', 'freeCodeCamp', 'Beginner'], ['JavaScript Algorithms and Data Structures', 'freeCodeCamp', 'Beginner']]],
  [/./, [['AWS Cloud Practitioner', 'Amazon Web Services', 'Beginner'], ['Oracle Certified Java Associate', 'Oracle', 'Intermediate'], ['Meta Back-End Developer Certificate', 'Meta / Coursera', 'Beginner']]],
];
export const certificationsFor = (role: string) => CERTS.find(([r]) => r.test(role))![1].map(([name, provider, level]) => ({ name, provider, level }));
const WEAK = [/^worked on/i, /^responsible for/i, /^helped (to )?/i, /^involved in/i, /^was part of/i];
const VERBS = ['Built', 'Designed', 'Implemented', 'Optimised', 'Led', 'Delivered'];
export function rewriteBullets(bullets: string[], role: string): { original: string; improved: string }[] {
  return bullets.map((b) => {
    let t = b.trim().replace(/\.$/, '');
    const weak = WEAK.some((w) => w.test(t));
    if (weak) t = t.replace(WEAK.find((w) => w.test(t))!, '');
    t = t.charAt(0).toUpperCase() + t.slice(1);
    const verb = VERBS[hashString(b) % VERBS.length];
    const startsStrong = /^(Built|Designed|Implemented|Optimi[sz]ed|Led|Delivered|Developed|Created|Reduced|Improved|Increased)\b/.test(t);
    let out = startsStrong ? t : `${verb} ${t.charAt(0).toLowerCase()}${t.slice(1)}`;
    if (!/\d/.test(out)) out += ` ${role.toLowerCase().includes('design') ? '[add a result, e.g. task time or satisfaction before and after]' : '[add a result, e.g. users served, time saved or load time before and after]'}`;
    return { original: b, improved: out + '.' };
  });
}
export function coverLetter(profile: any, job: any, company: any): string {
  const skills = (job?.skills || []).slice(0, 3).join(', ') || (profile?.skills || []).slice(0, 3).map((s: any) => s.name).join(', ');
  const proj = profile?.projects?.[0];
  return `Dear Hiring Manager,\n\nI am excited to apply for the ${job?.title || 'open'} role at ${company?.name || 'your company'}. As a ${profile?.degree || 'B.Tech'} ${profile?.branch?.split(' (')[0] || ''} student with hands-on experience in ${skills}, I am eager to contribute to your team from day one.\n\n${proj ? `I recently built ${proj.name}, ${proj.description.charAt(0).toLowerCase()}${proj.description.slice(1)} ` : ''}${profile?.internships?.[0] ? `My internship at ${profile.internships[0].company} taught me how production teams collaborate through code reviews, testing and continuous delivery. ` : ''}I enjoy solving problems systematically and learning quickly, and I would welcome the chance to discuss how I can add value to ${company?.name || 'your team'}.\n\nThank you for your time and consideration.\n\nSincerely,\n${profile?.fullName || 'Candidate'}`;
}

// ---------- Interview evaluation ----------
const FILLERS = /\b(um+|uh+|er+|like|you know|basically|actually|sort of|kind of)\b/gi;
export function evaluateAnswer(q: any, transcript: string, durationSec = 0) {
  const t = (transcript || '').trim();
  const wc = wordCount(t);
  if (!t || wc < 3) {
    return { score: 0, status: 'Wrong' as const, feedback: ['No answer was captured for this question.', 'Try answering out loud, even briefly, to get feedback.'], improvements: ['Practise a 60–90 second structured answer.'], keywordHits: [] as string[], missingKeywords: q.keywords || [], wordCount: wc };
  }
  const kws: string[] = q.keywords || [];
  const hits = kws.filter((k) => hasTerm(t, k.trim()) || t.toLowerCase().includes(k.trim().toLowerCase().replace(/s$/, '')));
  const kwRatio = kws.length ? hits.length / kws.length : 0.5;
  const ideal = q.category === 'hr' ? [45, 160] : [35, 140];
  const lenScore = wc < ideal[0] ? wc / ideal[0] : wc > ideal[1] * 1.6 ? 0.6 : 1;
  const star = ['situation', 'task', 'action', 'result', 'because', 'for example', 'for instance', 'led to', 'resulting', 'improved', 'learned'].filter((m) => t.toLowerCase().includes(m)).length;
  const structure = Math.min(1, star / 3);
  const fillers = (t.match(FILLERS) || []).length;
  const fillerRate = fillers / Math.max(wc, 1);
  const concrete = /\d/.test(t) ? 1 : 0;
  let score = 1.5 + kwRatio * 4.2 + lenScore * 1.8 + structure * 1.2 + concrete * 0.6 + (fillerRate < 0.03 ? 0.7 : fillerRate < 0.07 ? 0.3 : 0);
  // Fluent but off-topic: none of the expected points came up, so length and structure must not earn a pass.
  if (kws.length && !hits.length) score = Math.min(score, 2.5);
  score = clamp(Math.round(score * 10) / 10, 0, 10);
  const status = score >= 7 ? ('Correct' as const) : score >= 4 ? ('Partial' as const) : ('Wrong' as const);
  const feedback: string[] = [];
  if (hits.length) feedback.push(`Good coverage of key ideas: ${hits.slice(0, 4).join(', ')}.`);
  if (kwRatio < 0.5) feedback.push(`Missing important points: ${kws.filter((k) => !hits.includes(k)).slice(0, 4).join(', ')}.`);
  if (structure >= 0.66) feedback.push('Clear structure with reasoning and outcome.');
  if (concrete) feedback.push('Great use of concrete numbers or examples.');
  if (!feedback.length) feedback.push('Answer is on topic but would benefit from a clearer structure.');
  const improvements: string[] = [];
  if (wc < ideal[0]) improvements.push(`Expand your answer — aim for about ${ideal[0] + 20}+ words (60–90 seconds).`);
  if (wc > ideal[1] * 1.6) improvements.push('Keep it concise; trim to the most relevant points.');
  if (!concrete) improvements.push('Add a measurable impact or concrete example.');
  if (fillerRate >= 0.05) improvements.push(`Reduce filler words (${fillers} detected).`);
  if (structure < 0.4 && q.category === 'hr') improvements.push('Use the STAR method (Situation, Task, Action, Result).');
  if (!improvements.length) improvements.push('End with a clear value statement tying back to the role.');
  void durationSec;
  return { score, status, feedback, improvements, keywordHits: hits, missingKeywords: kws.filter((k) => !hits.includes(k)), wordCount: wc };
}

export function gradeFor(score: number) {
  return score >= 85 ? 'A (Excellent)' : score >= 70 ? 'B (Good)' : 'C (Needs Improvement)';
}

export function interviewInsights(perQuestion: any[], durationSec: number) {
  const answered = perQuestion.filter((q) => q.score > 0);
  const avgScore = avg(perQuestion.map((q) => q.score));
  const tech = perQuestion.filter((q) => q.category === 'technical');
  const hr = perQuestion.filter((q) => q.category !== 'technical');
  const words = avg(answered.map((q) => q.wordCount || 0));
  const f = (n: number) => round(clamp(n, 1, 10), 1);
  return {
    Communication: f(avg((hr.length ? hr : perQuestion).map((q) => q.score)) * 0.6 + clamp(words / 12, 0, 4)),
    'Role Understanding': f(avgScore * 0.9 + 0.8),
    'Problem Solving': f(avg((tech.length ? tech : perQuestion).map((q) => q.score)) * 0.9 + 0.7),
    'Technical Knowledge': f(avg((tech.length ? tech : perQuestion).map((q) => q.score))),
    Confidence: f((answered.length / Math.max(perQuestion.length, 1)) * 6 + (durationSec > 0 ? 3 : 0) + clamp(avgScore / 10, 0, 1)),
  };
}
export function interviewNarrative(perQuestion: any[], insights: Record<string, number>) {
  const strengths: string[] = [];
  const improvements: string[] = [];
  const best = Object.entries(insights).sort((a, b) => b[1] - a[1]);
  strengths.push(`Strongest area: ${best[0][0]} (${best[0][1]}/10)`);
  if (perQuestion.some((q) => q.status === 'Correct')) strengths.push('Delivered strong, relevant answers on several questions');
  if (perQuestion.filter((q) => q.score > 0).length === perQuestion.length) strengths.push('Answered every question — great persistence');
  improvements.push(`Focus next on ${best[best.length - 1][0]} (${best[best.length - 1][1]}/10)`);
  const weak = perQuestion.filter((q) => q.status !== 'Correct').slice(0, 2);
  weak.forEach((q) => improvements.push(`Revisit: "${q.text.slice(0, 70)}${q.text.length > 70 ? '…' : ''}"`));
  const nextSteps = ['Review the AI suggested answers for the weakest questions', 'Practise again to improve consistency', 'Generate a personalised preparation plan from this report'];
  return { strengths, improvements, nextSteps };
}

// ---------- Coding feedback & simulated execution ----------
export function codingFeedback(problem: any, results: { passed: boolean }[], code: string) {
  const total = results.length || 1;
  const passed = results.filter((r) => r.passed).length;
  const ratio = passed / total;
  const lines = code.split('\n').filter((l) => l.trim() && !/^\s*(\/\/|#|\*|\/\*)/.test(l));
  const hasLoopOrRec = /\b(for|while|map|reduce|filter)\b|recurs/.test(code);
  const usesMap = /Map\(|\{\}|dict|HashMap|unordered_map|Set\(|set\(/.test(code);
  const nested = (code.match(/\bfor\b/g) || []).length >= 2 && !/dfs|recurs/.test(code);
  const feedback: string[] = [];
  if (ratio === 1) feedback.push('All test cases passed — solid implementation.');
  else if (ratio > 0) feedback.push(`Passed ${passed}/${total} test cases. Check edge cases such as empty input, duplicates and negative values.`);
  else feedback.push('No test cases passed yet. Re-read the problem statement and trace the first example by hand.');
  if (nested && /O\(n\)/.test(problem.solution?.timeComplexity || '')) feedback.push(`Nested loops suggest O(n²) — the optimal solution is ${problem.solution.timeComplexity} (hint: use a ${problem.topics?.includes('Hash Table') ? 'hash map' : 'single pass'}).`);
  if (usesMap) feedback.push('Good use of an auxiliary data structure for fast lookups.');
  if (lines.length > 35) feedback.push('Consider splitting logic into helper functions for readability.');
  if (!hasLoopOrRec && ratio < 1) feedback.push('Your solution may be missing iteration — most solutions require traversing the input.');
  return {
    problemSolving: clamp(Math.round(ratio * 85 + (usesMap ? 8 : 4) + 3), 0, 100),
    codeQuality: clamp(Math.round(60 + ratio * 25 + (lines.length <= 35 ? 10 : 0)), 0, 100),
    efficiency: clamp(Math.round(55 + ratio * 25 + (nested ? -10 : 15)), 0, 100),
    feedback,
  };
}

/** Heuristic stand-in for sandboxed execution of non-JavaScript languages. Clearly labelled "simulated". */
export function simulateExecution(problem: any, language: string, code: string, cases: any[]) {
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*|#.*|"""[\s\S]*?"""/g, '').replace(/\s+/g, '');
  const body = strip(code);
  const starter = strip(problem.starterCode?.[language] || '');
  const noImpl = !body || body === starter || (!/return/.test(code) && language !== 'python') || (language === 'python' && !/return/.test(code));
  const ref = (problem.solution?.python || '') + ' ' + (problem.solution?.javascript || '');
  const sig = new Set((ref.match(/\b(for|while|if|sorted|sort|dict|map|Map|set|Set|append|push|enumerate|range|len|length|max|min|stack|pop|sum|join|split|reverse|Counter|abs)\b|[+\-*/%<>=&|^]{1,2}/g) || []));
  const mine = new Set(code.match(/\b(for|while|if|sorted|sort|dict|map|Map|set|Set|append|push|enumerate|range|len|length|max|min|stack|pop|sum|join|split|reverse|Counter|abs)\b|[+\-*/%<>=&|^]{1,2}/g) || []);
  const sim = sig.size ? [...sig].filter((s) => mine.has(s)).length / sig.size : 0;
  const fn = language === 'python' ? problem.pythonName : problem.functionName;
  const hasFn = code.includes(fn);
  const ratio = noImpl || !hasFn ? 0 : clamp(sim / 0.55, 0.25, 1);
  const passN = Math.floor(ratio * cases.length + (ratio >= 0.95 ? 0.5 : 0));
  return cases.map((c, i) => ({
    testId: c.id, input: c.inputDisplay, expected: c.expected, hidden: c.hidden,
    actual: i < passN ? c.expected : noImpl ? null : '(simulated) output differs from expected', passed: i < passN, error: noImpl ? 'No implementation found (function body is empty)' : undefined,
  }));
}

// ---------- Coach ----------
export interface CoachCtx { profile: any; prefs: any; resume?: any; ats?: any; gap?: any; topJobs?: any[]; resources?: any[]; reports?: any[]; codeReports?: any[]; roleName: string; attachments?: { name: string; text: string }[] }
export function coachReply(ctx: CoachCtx, message: string): string {
  const m = message.toLowerCase();
  const name = ctx.profile?.fullName?.split(' ')[0] || 'there';
  const miss = (ctx.gap?.missing || []).slice(0, 4).map((s: any) => s.name);
  const lastI = ctx.reports?.[0];
  if (/cover letter/.test(m)) {
    return `Here is a starting point for your cover letter, ${name}:\n\n> I am excited to apply for the ${ctx.roleName} role. My project **${ctx.profile.projects?.[0]?.name || '[your strongest project]'}** taught me [the skill the job asks for]…\n\nTip: keep it to 3 short paragraphs — *why this company*, *proof you can do the job*, *call to action*. I can generate a tailored letter from the **Resume Builder → Tailor Resume → Generate Cover Letter** tool.`;
  }
  if (/resume|cv|ats/.test(m)) {
    const s = ctx.ats?.score;
    return `Your current ATS score is **${s ?? '—'}/100**${ctx.ats ? ` (${ctx.ats.grade})` : ''}.\n\n**Quick wins to improve it:**\n${(ctx.ats?.suggestions || []).slice(0, 3).map((x: any) => `- ${x.text} (+${x.impact}%)`).join('\n') || '- Add quantified achievements to each bullet'}\n${miss.length ? `- Missing keywords for ${ctx.roleName}: **${miss.join(', ')}**\n` : ''}\nOpen **Resume Builder → Tailor Resume** to apply these with one click, or **Compare with Job Description** to check a specific posting.`;
  }
  if (/job|apply|opening|vacanc|opportunit|hiring/.test(m)) {
    const list = (ctx.topJobs || []).slice(0, 4);
    return `Based on your ${ctx.profile.skills?.length ? `skills (${ctx.profile.skills.slice(0, 4).map((s: any) => s.name).join(', ')})` : 'target role'} and preferences, these are your best matches right now:\n\n${list.map((j: any, i: number) => `${i + 1}. **${j.title}** — ${j.company} (${j.location}) · **${j.matchScore}% match**`).join('\n')}\n\nGo to **Jobs → For You** to review, tailor your resume and apply — or enable Auto Apply for roles above ${ctx.prefs?.autoApply?.minMatchScore || 85}% match.`;
  }
  if (/interview|mock|question/.test(m)) {
    return `Let's get you interview-ready for **${ctx.roleName}**.\n\n${lastI ? `Your last mock interview scored **${lastI.overallScore}%**. Your weakest area was **${Object.entries(lastI.insights).sort((a: any, b: any) => a[1] - b[1])[0][0]}**.\n\n` : ''}**Suggested plan:**\n1. Do one HR mock interview (20–30 min) to practise STAR answers\n2. Take a Technical mock covering DSA, OOP, DBMS and OS\n3. Finish with a Code Test on arrays and strings\n\nStart from **AI Mock Interview**. After each attempt I'll update your preparation plan.`;
  }
  if (/roadmap|plan|month|path|career/.test(m)) {
    const stages = ctx.gap?.roadmap?.stages || [];
    return `Here is a ${ctx.roleName} roadmap tailored to you, ${name} (readiness **${ctx.gap?.readiness ?? '—'}%**):\n\n${stages.map((s: any, i: number) => `**${i + 1}. ${s.title}** (${s.duration}) — ${s.skills.join(', ')}\n   Milestones: ${s.milestones.join('; ')}`).join('\n\n')}\n\nYour biggest gaps right now: **${miss.join(', ') || 'none — great job!'}**.`;
  }
  if (/skill|learn|course|upskill|certif|gap/.test(m)) {
    return `**Skill-gap analysis for ${ctx.roleName}** — readiness ${ctx.gap?.readiness ?? '—'}%\n\n✅ You already have: ${(ctx.gap?.matched || []).slice(0, 6).join(', ') || '—'}\n⚠️ To learn next: ${miss.join(', ') || '—'}\n\n**Recommended resources:**\n${(ctx.resources || []).slice(0, 3).map((r: any) => `- ${r.title} (${r.type}, ${r.level})`).join('\n') || '- Browse Interview Preparation → Topics Library'}\n\nWant me to add these to your preparation plan?`;
  }
  return `Hi ${name}! I'm your AI Career Coach. I can see you're a ${ctx.profile.degree} ${ctx.profile.branch?.split(' (')[0]} student targeting **${ctx.roleName}** roles with a resume score of **${ctx.ats?.score ?? '—'}**.\n\nI can help you:\n- **Find the right jobs** that match your skills\n- **Improve your resume** and ATS score\n- **Practise interviews** with feedback\n- **Plan your career** with a personalised roadmap and skill-gap analysis\n\nWhat would you like to work on?`;
}

// ---------- Preparation plan & recommendations ----------
export function recommendResources(gapNames: string[], resources: any[], role: string, limit = 6) {
  const names = gapNames.map((g) => g.toLowerCase());
  return resources
    .map((r) => {
      const hay = `${r.title} ${r.topicArea} ${r.technology} ${(r.tags || []).join(' ')}`.toLowerCase();
      const hit = names.filter((n) => hay.includes(n)).length;
      const roleHit = hay.includes(role.toLowerCase().split(' ')[0]) ? 1 : 0;
      return { r, score: hit * 3 + roleHit + (r.recommended ? 2 : 0) + (r.level === 'Beginner' ? 0.5 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.r.id.localeCompare(b.r.id))
    .slice(0, limit)
    .map((x) => x.r);
}
export function buildPlan(profile: any, role: string, gap: any, reports: any[], codeReports: any[], resources: any[]) {
  const weakCats = new Map<string, number[]>();
  reports.slice(0, 4).forEach((r) => r.questions.forEach((q: any) => { const k = q.category === 'technical' ? 'Technical fundamentals' : q.category === 'role' ? 'Role-based' : 'Behavioural (HR)'; weakCats.set(k, [...(weakCats.get(k) || []), q.score]); }));
  const weakest = [...weakCats.entries()].map(([k, v]) => [k, avg(v)] as const).sort((a, b) => a[1] - b[1]);
  const focus = uniq([...(weakest[0] ? [weakest[0][0]] : []), ...(gap.missing || []).slice(0, 3).map((m: any) => m.name)]).slice(0, 4);
  const pick = (names: string[], n = 3) => recommendResources(names, resources, role, n).map((r) => r.id);
  const miss = (gap.missing || []).map((m: any) => m.name);
  const weeks = [
    { week: 1, title: 'Strengthen the foundations', goal: 'Revisit core CS and DSA basics', topics: ['Arrays & strings', 'Hash maps', 'Time/space complexity'], resourceIds: pick(['DSA', 'Data Structures', 'Algorithms']) },
    { week: 2, title: weakest[0] ? `Fix your weakest area: ${weakest[0][0]}` : 'Core CS – OS, DBMS, Networks', goal: 'Answer common questions in 60–90 seconds', topics: ['Processes & threads', 'ACID & indexes', 'HTTP & REST'], resourceIds: pick(['Operating Systems', 'DBMS', 'Computer Networks', 'Interview']) },
    { week: 3, title: `Close skill gaps: ${miss.slice(0, 2).join(', ') || 'advanced topics'}`, goal: 'Build one small project using the missing skills', topics: miss.slice(0, 3).length ? miss.slice(0, 3) : ['System design basics'], resourceIds: pick(miss.length ? miss : ['System Design']) },
    { week: 4, title: 'Mock interviews & code tests', goal: 'Complete 3 mock interviews and 2 code tests; target 85%+', topics: ['STAR answers', 'Live coding', 'Mock interview retakes'], resourceIds: pick(['Interview', 'Mock', 'Problem Solving']) },
  ];
  return { focusAreas: focus.length ? focus : ['DSA', 'Problem Solving', 'Core CS'], weeks, rationale: `Built from your ${role} target, skill gaps (${miss.slice(0, 3).join(', ') || 'none'}), ${reports.length} interview reports and ${codeReports.length} code test reports.` };
}
