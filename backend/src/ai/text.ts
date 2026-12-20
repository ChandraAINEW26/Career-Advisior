import { repo } from '../repositories/index.js';
import { escapeRegex } from '../utils.js';

interface SkillDef { name: string; aliases: string[]; category: string }
let dict: SkillDef[] | null = null;
export async function skillDict(): Promise<SkillDef[]> {
  if (!dict) dict = (await repo('skills').all()).map((s: any) => ({ name: s.name, aliases: s.aliases || [], category: s.category }));
  return dict;
}
export function resetSkillDict() { dict = null; }

function variants(s: SkillDef): string[] {
  const v = [s.name, ...s.aliases];
  if (s.name.endsWith('s') && s.name.length > 4) v.push(s.name.slice(0, -1));
  if (s.name === 'Data Structures') v.push('data structure');
  if (s.name === 'Algorithms') v.push('algorithm');
  if (s.name === 'Testing') v.push('unit test', 'tests', 'test cases');
  if (s.name === 'Product Management') v.push('product manager', 'product strategy');
  if (s.name === 'System Design') v.push('system architecture', 'scalable systems', 'scalable');
  if (s.name === 'Communication') v.push('communicat');
  if (s.name === 'Problem Solving') v.push('problem-solving', 'problem solver');
  if (s.name === 'Teamwork') v.push('collaborat', 'team player');
  return v;
}
const reCache = new Map<string, RegExp>();
function re(term: string) {
  let r = reCache.get(term);
  if (!r) { r = new RegExp(`(?<![A-Za-z0-9])${escapeRegex(term)}(?![A-Za-z0-9])`, 'i'); reCache.set(term, r); }
  return r;
}
export const hasTerm = (text: string, term: string) => re(term).test(text);

/** Returns canonical skill names found in free text (word-boundary, alias aware). */
export async function findSkills(text: string): Promise<string[]> {
  const d = await skillDict();
  return d.filter((s) => variants(s).some((v) => (v.length > 12 && !v.includes(' ') ? text.toLowerCase().includes(v.toLowerCase()) : re(v).test(text)) || (['communicat', 'collaborat'].includes(v) && text.toLowerCase().includes(v)))).map((s) => s.name);
}
export const words = (t: string) => (t.match(/[A-Za-z0-9+#./'-]+/g) || []);
export const wordCount = (t: string) => words(t).length;
export const sentences = (t: string) => t.split(/(?<=[.!?])\s+/).filter(Boolean);

export function resumeText(sections: any): string {
  if (!sections) return '';
  const p = sections.personal || {};
  const parts: string[] = [p.fullName, p.headline, p.email, p.location, p.linkedin, p.github, p.portfolio, sections.summary];
  for (const e of sections.experience || []) parts.push(e.title, e.company, ...(e.bullets || []));
  for (const e of sections.internships || []) parts.push(e.title || e.role, e.company, ...(e.bullets || []), e.description);
  for (const e of sections.education || []) parts.push(e.degree, e.institution, e.grade);
  for (const pr of sections.projects || []) parts.push(pr.name, pr.description, ...(pr.tech || []));
  for (const c of sections.certifications || []) parts.push(c.name, c.issuer);
  parts.push(...(sections.skills || []));
  return parts.filter(Boolean).join('\n');
}
export function bulletsOf(sections: any): string[] {
  const b: string[] = [];
  for (const e of sections?.experience || []) b.push(...(e.bullets || []));
  for (const e of sections?.internships || []) b.push(...(e.bullets || []), ...(e.description ? [e.description] : []));
  for (const p of sections?.projects || []) if (p.description) b.push(p.description);
  return b.filter(Boolean);
}
