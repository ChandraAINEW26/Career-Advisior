import { ExternalLink } from 'lucide-react';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function jobSearchUrls(role: string, city = '') {
  const place = city && !/^remote$/i.test(city) ? city : '';
  const li = new URLSearchParams({ keywords: role });
  li.set('location', place ? `${place}, India` : 'India');
  return { linkedin: `https://www.linkedin.com/jobs/search/?${li}`, naukri: `https://www.naukri.com/${slug(role)}-jobs${place ? `-in-${slug(place)}` : ''}` };
}
/** Opens the student's own search on LinkedIn and Naukri in a new tab. */
export default function JobSearchLinks({ role, city }: { role: string; city?: string }) {
  if (!slug(role)) return null;
  const u = jobSearchUrls(role, city);
  const cls = 'inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DDD6F7] bg-white px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50';
  return <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-ink-500">Search “{role}”{city ? ` in ${city}` : ''} on</span>
    <a className={cls} href={u.linkedin} target="_blank" rel="noreferrer">LinkedIn<ExternalLink className="h-3.5 w-3.5" /></a>
    <a className={cls} href={u.naukri} target="_blank" rel="noreferrer">Naukri<ExternalLink className="h-3.5 w-3.5" /></a></div>;
}
