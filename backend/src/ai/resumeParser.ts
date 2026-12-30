import type { Line, LinkedInDoc } from './extract.js';
import { findSkills } from './text.js';
import { newId } from '../utils.js';

const HEADINGS: [string, RegExp][] = [
  ['summary', /^(professional |career |executive )?(summary|objective|profile|about( me)?)$/i],
  ['experience', /^((work|professional|relevant|industry) )?(experience|employment|work history|employment history)$|^internships?( experience)?$|^experience (and|&) internships?$/i],
  ['education', /^(education|academics?|academic (background|details|qualifications?)|educational qualifications?|qualifications?)$/i],
  ['skills', /^((key|technical|core|professional) )?(skills|competencies|technologies|tech stack)( (and|&) (tools|technologies|interests))?$/i],
  ['projects', /^((academic|personal|key|major|selected) )?projects?( (work|experience))?$/i],
  ['certifications', /^(certifications?|certificates?|courses|licen[cs]es)( (and|&) (certifications?|courses|training))?$/i],
  ['languages', /^languages?( known)?$/i],
  ['other', /^(achievements?|awards?|honou?rs|activities|extra-?curricular( activities)?|interests|hobbies|references?|declaration|publications?|volunteer(ing)?( experience)?|personal details|strengths)( (and|&) .+)?$/i],
];
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const POINT = `(?:${MONTH}\\s*'?\\d{2,4}|\\d{1,2}/\\d{4}|(?:19|20)\\d{2})`;
const RANGE = new RegExp(`\\(?\\s*(${POINT})\\s*(?:-|–|—|to)\\s*(${POINT}|present|current|now|ongoing|till date)\\s*\\)?`, 'i');
const SINGLE = new RegExp(`\\(?\\s*(${POINT})\\s*\\)?\\s*$`, 'i');
const BULLET = /^\s*[•●▪◦‣∙·*\-–o]\s+/;
const DEGREE = /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|m\.?\s?e\b|b\.?\s?sc|m\.?\s?sc|bca|mca|m\.c\.a|b\.c\.a|bba|mba|b\.?\s?com|ph\.?d|bachelor|master|diploma|intermediate|higher secondary|senior secondary|ssc|hsc|class (x|xii|10|12)|10th|12th)\b/i;
const SCHOOL = /\b(university|college|institute|school|academy|iit|nit|iiit|jntu|bits)\b/i;
const ROLE = /\b(engineer|developer|intern|analyst|manager|designer|lead|consultant|trainee|associate|scientist|administrator|architect|tester|assistant|specialist|executive|officer|coordinator)\b/i;
const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s,|–—:-]+|[\s,|–—:-]+$/g, '').trim();

function dates(s: string) {
  const r = s.match(RANGE);
  if (r) { const current = /present|current|now|ongoing|till/i.test(r[2]); return { start: clean(r[1]), end: current ? '' : clean(r[2]), current, rest: clean(s.replace(r[0], ' ')) }; }
  const o = s.match(SINGLE);
  return o ? { start: '', end: clean(o[1]), current: false, rest: clean(s.replace(o[0], ' ')) } : { start: '', end: '', current: false, rest: clean(s) };
}
/** Splits a section into entries: heading line(s) followed by bullets or wrapped sentences. */
function entries(lines: string[]) {
  const out: { head: string[]; bullets: string[] }[] = [];
  for (const raw of lines) {
    const bullet = BULLET.test(raw); const t = clean(raw.replace(BULLET, ''));
    if (!t) continue;
    const cur = out[out.length - 1];
    const dated = RANGE.test(t);
    const looksHead = !bullet && t.length < 110 && !/[.;]$/.test(t) && /^[A-Z0-9]/.test(t);
    if (bullet && cur) cur.bullets.push(t);
    else if (!cur || (looksHead && (cur.bullets.length > 0 || (dated && cur.head.some((h) => RANGE.test(h)))))) out.push({ head: [t], bullets: [] });
    else if (cur.bullets.length && !bullet) cur.bullets[cur.bullets.length - 1] += ` ${t}`;
    else if (looksHead && cur.head.length < 3) cur.head.push(t);
    else cur.bullets.push(t);
  }
  return out;
}
function experience(lines: string[]) {
  return entries(lines).map((e) => {
    const d = dates(e.head.join(' | '));
    const parts = d.rest.split(/\s+\|\s+|\s{3,}|\s+[–—-]\s+|\s+at\s+|,\s+/).map(clean).filter(Boolean);
    const ti = Math.max(0, parts.findIndex((p) => ROLE.test(p)));
    const others = parts.filter((_, i) => i !== ti);
    return { id: newId('ex'), title: parts[ti] || '', company: others[0] || '', location: others.slice(1).join(', '), start: d.start, end: d.end, current: d.current, bullets: e.bullets };
  }).filter((e) => e.title || e.company).slice(0, 12);
}
function education(lines: string[]) {
  const out: any[] = [];
  for (const raw of lines) {
    const t = clean(raw.replace(BULLET, '')); if (!t) continue;
    const grade = t.match(/((?:c?gpa|percentage|marks|grade)\s*[:-]?\s*[\d.]+(?:\s*\/\s*\d+)?\s*%?|\b\d{2}(?:\.\d+)?\s*%)/i)?.[1] || '';
    const d = dates(grade ? t.replace(grade, ' ') : t);
    const parts = d.rest.split(/\s+\|\s+|\s{3,}|\s+[–—-]\s+|,\s+/).map(clean).filter(Boolean);
    const school = parts.find((p) => SCHOOL.test(p)) || '';
    const degree = DEGREE.test(d.rest) ? parts.filter((p) => p !== school && !/^[A-Z][a-z]+$/.test(p)).join(', ') || d.rest : '';
    let cur = out[out.length - 1];
    if (!cur || (degree && cur.degree) || (school && cur.institution)) { cur = { id: newId('ed'), degree: '', institution: '', start: '', end: '', grade: '' }; out.push(cur); }
    cur.degree ||= degree; cur.institution ||= school; cur.start ||= d.start; cur.end ||= d.end; cur.grade ||= clean(grade);
  }
  return out.filter((e) => e.degree || e.institution).slice(0, 8);
}
async function projects(lines: string[]) {
  const list = entries(lines).slice(0, 12);
  return Promise.all(list.map(async (e) => {
    const all = [...e.head.slice(1), ...e.bullets];
    const ti = all.findIndex((l) => /^(tech(nologies|nology| stack)?( used)?|tools|stack|built with)\s*[:-]/i.test(l));
    const techLine = ti >= 0 ? all.splice(ti, 1)[0].replace(/^[^:-]+[:-]/, '') : '';
    const d = dates(e.head[0]);
    const inline = d.rest.match(/^(.*?)\s*(?:\||\(|\s[–—-]\s)\s*([^)]*)\)?$/);
    const inlineTech = inline && (await findSkills(inline[2])).length ? inline[2] : '';
    const tech = (techLine || inlineTech).split(/[,|/]/).map(clean).filter(Boolean).slice(0, 12);
    return { id: newId('pj'), name: clean(inlineTech && inline ? inline[1] : d.rest).slice(0, 120), description: all.join(' ').slice(0, 800), tech, link: '' };
  }));
}

export interface ParsedResume { personal: Record<string, string>; summary: string; experience: any[]; education: any[]; skills: string[]; projects: any[]; internships: any[]; certifications: any[]; languages: any[]; links: any[] }
/** Rule-based resume reader for text-based resumes with ordinary section headings. */
export async function parseResume(text: string): Promise<ParsedResume> {
  const blocks: Record<string, string[]> = { top: [] };
  let cur = 'top';
  for (const line of text.split('\n')) {
    const h = clean(line.replace(/[^\p{L}&\- ]/gu, ' '));
    const hit = h.length < 45 && !BULLET.test(line) ? HEADINGS.find(([, r]) => r.test(h)) : undefined;
    if (hit) { cur = hit[0]; blocks[cur] ??= []; } else blocks[cur].push(line);
  }
  const all = text.replace(/\n/g, ' ');
  const top = blocks.top.map(clean).filter(Boolean);
  const url = (re: RegExp) => (all.match(re)?.[0] || '').replace(/[.,;)]+$/, '');
  const name = top.find((l) => l.length < 50 && !/[\d@:/]/.test(l) && l.split(' ').length <= 5 && !/^(resume|curriculum vitae|cv)$/i.test(l)) || '';
  const headline = top.find((l) => l !== name && l.length < 80 && !/[@/]|\d{5}/.test(l) && ROLE.test(l)) || '';
  const section = (blocks.skills || []).flatMap((l) => l.replace(BULLET, '').replace(/^[^:,]{2,40}:\s*/, '').split(/[,|•·;]|\s{3,}/)).map(clean).filter((s) => s.length > 1 && s.length <= 40);
  const langs = (blocks.languages || []).flatMap((l) => l.replace(BULLET, '').split(/[,|•;]/)).map(clean).filter((s) => s && s.length < 40);
  return {
    personal: { fullName: name, headline, email: url(/[\w.+-]+@[\w-]+\.[\w.-]+/), phone: clean((all.match(/(?:\+|\()?\d[\d\s().-]{8,17}\d/g) || []).find((m) => { const n = m.replace(/\D/g, '').length; return n >= 10 && n <= 13; }) || ''), location: '', linkedin: url(/(https?:\/\/)?(www\.)?linkedin\.com\/[^\s|,]+/i), github: url(/(https?:\/\/)?(www\.)?github\.com\/[^\s|,]+/i), portfolio: '' },
    summary: clean((blocks.summary || []).join(' ')).slice(0, 1500), experience: experience(blocks.experience || []), education: education(blocks.education || []),
    skills: [...new Set(section.length ? section : await findSkills(text))].slice(0, 50), projects: (await projects(blocks.projects || [])).filter((p) => p.name), internships: [],
    certifications: (blocks.certifications || []).map((l) => clean(l.replace(BULLET, ''))).filter(Boolean).slice(0, 12).map((l) => { const d = dates(l); const [n, ...by] = d.rest.split(/\s+[–—|-]\s+|\s+by\s+|,\s+/); return { id: newId('ce'), name: clean(n), issuer: clean(by.join(', ')), year: d.end || d.start }; }),
    languages: langs.slice(0, 8).map((l) => { const m = l.match(/^([\p{L} ]+?)\s*[(:–-]\s*([^)]+)\)?$/u); return m ? { name: clean(m[1]), level: clean(m[2]) } : { name: l, level: 'Professional' }; }), links: [],
  };
}

const DURATION = /\s*\(?\b\d+\s+(?:years?|yrs?|months?|mos?)(?:\s+\d+\s+(?:months?|mos?))?\)?\s*$/i;
/** Reads LinkedIn's profile PDF. Company names are set in larger type than job titles, which separates several roles at one employer. */
export async function parseLinkedIn(doc: LinkedInDoc): Promise<ParsedResume> {
  const side: Record<string, string[]> = { contact: [] };
  let cur = 'contact';
  for (const { text } of doc.side) {
    const h = text.toLowerCase();
    if (['contact', 'top skills', 'languages', 'certifications', 'honors-awards', 'publications', 'patents'].includes(h)) { cur = h; side[cur] ??= []; } else side[cur].push(text);
  }
  const main: Record<string, Line[]> = { top: [] };
  cur = 'top';
  for (const l of doc.main) {
    const h = l.text.toLowerCase();
    if (['summary', 'experience', 'education'].includes(h)) { cur = h; main[cur] ??= []; } else main[cur].push(l);
  }
  const contact = side.contact.join('');
  const [name, ...rest] = main.top.map((l) => l.text);
  const location = rest.length > 1 ? rest[rest.length - 1] : '';
  const headline = (location ? rest.slice(0, -1) : rest).join(' ');

  const ex = main.experience || [];
  const starts = ex.map((l, i) => (i > 0 && RANGE.test(l.text) && l.text.replace(RANGE, '').replace(DURATION, '').replace(/[()\s·]/g, '') === '' ? i : -1)).filter((i) => i > 0);
  let company = '';
  const heads = starts.map((d) => {
    let first = d - 1;
    const above = (i: number) => { let k = i - 1; if (k >= 0 && DURATION.test(ex[k].text) && ex[k].text.replace(DURATION, '') === '') k--; return k; };
    const c = above(d - 1);
    if (c >= 0 && (ex[c].size > ex[d - 1].size + 0.2 || !company)) { company = ex[c].text; first = c; }
    return { first, d, company, title: ex[d - 1].text };
  });
  const experience = heads.map((h, i) => {
    const r = dates(ex[h.d].text.replace(DURATION, ''));
    const body = ex.slice(h.d + 1, i + 1 < heads.length ? heads[i + 1].first : ex.length).map((l) => l.text);
    const place = body[0] && body[0].length < 70 && !/[.;:]$/.test(body[0]) && !BULLET.test(body[0]) && /^[A-Z][\w .'-]+(, [A-Z][\w .'-]+){1,3}$/.test(body[0]) ? body.shift()! : '';
    const bullets: string[] = [];
    for (const t of body) { if (BULLET.test(t) || !bullets.length || /[.!?]$/.test(bullets[bullets.length - 1])) bullets.push(clean(t.replace(BULLET, ''))); else bullets[bullets.length - 1] += ` ${clean(t)}`; }
    return { id: newId('ex'), title: h.title, company: h.company, location: place, start: r.start, end: r.end, current: r.current, bullets: bullets.filter(Boolean) };
  });

  const schools: { school: string; detail: string }[] = [];
  const ed = main.education || []; const big = Math.max(0, ...ed.map((l) => l.size));
  for (const l of ed) { if (!schools.length || l.size >= big - 0.2) schools.push({ school: l.text, detail: '' }); else schools[schools.length - 1].detail += ` ${l.text}`; }
  const education = schools.map((s) => { const d = dates(s.detail.replace(/·/g, ' ')); return { id: newId('ed'), degree: d.rest, institution: s.school, start: d.start, end: d.end, grade: '' }; });

  const summary = clean((main.summary || []).map((l) => l.text).join(' ')).slice(0, 1500);
  const skills = [...new Set([...(side['top skills'] || []), ...(await findSkills([headline, summary, ...experience.flatMap((e) => [e.title, ...e.bullets])].join('. ')))])].filter((s) => s.length <= 60);
  return {
    personal: { fullName: name || '', headline: headline.slice(0, 160), email: contact.replace(/www\./gi, ' www.').match(/[\w.+-]+@[\w-]+(?:\.[a-z]{2,6})+/i)?.[0] || '', phone: clean(side.contact.find((l) => /\(?(Mobile|Home|Work)\)?$/.test(l) || /^\+?[\d\s()-]{10,18}$/.test(l))?.replace(/\(?(Mobile|Home|Work)\)?$/, '') || ''), location, linkedin: contact.match(/(?:www\.)?linkedin\.com\/in\/[^\s()]+/i)?.[0] || '', github: contact.match(/github\.com\/[^\s()]+/i)?.[0] || '', portfolio: '' },
    summary, experience, education, skills, projects: [], internships: [], certifications: (side.certifications || []).map((n) => ({ id: newId('ce'), name: n, issuer: '', year: '' })),
    languages: (side.languages || []).map((l) => { const m = l.match(/^(.+?)\s*\((.+)\)$/); return { name: m ? m[1] : l, level: m ? m[2] : 'Professional' }; }), links: [],
  };
}
