export default function ResumePreview({ sections: s, order, template = 'modern' }: { sections: any; order?: string[]; template?: string }) {
  const p = s.personal || {};
  const accent = template === 'classic' ? '#111827' : template === 'minimal' ? '#334155' : '#5B3FD9';
  const H = ({ children }: { children: React.ReactNode }) => <h3 className="mb-1 mt-3 border-b pb-0.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: accent, borderColor: accent + '55' }}>{children}</h3>;
  const blocks: Record<string, React.ReactNode> = {
    'Professional Summary': s.summary && <section key="sum"><H>Professional Summary</H><p>{s.summary}</p></section>,
    'Work Experience': s.experience?.length > 0 && <section key="we"><H>Work Experience</H>{s.experience.map((e: any) => <div key={e.id} className="mb-1.5"><div className="flex justify-between font-semibold"><span>{e.title} · {e.company}</span><span className="text-[10px] font-normal text-slate-500">{e.start} – {e.current ? 'Present' : e.end}</span></div><ul className="list-disc pl-4">{e.bullets?.map((b: string, i: number) => <li key={i}>{b}</li>)}</ul></div>)}</section>,
    Education: s.education?.length > 0 && <section key="ed"><H>Education</H>{s.education.map((e: any) => <div key={e.id} className="flex justify-between"><span><b>{e.degree}</b> — {e.institution}</span><span className="text-[10px] text-slate-500">{e.start} – {e.end} · {e.grade}</span></div>)}</section>,
    'Key Skills': s.skills?.length > 0 && <section key="sk"><H>Key Skills</H><p>{s.skills.join(' · ')}</p></section>,
    Projects: s.projects?.length > 0 && <section key="pr"><H>Projects</H>{s.projects.map((e: any) => <div key={e.id} className="mb-1"><b>{e.name}</b>{e.tech?.length ? <span className="text-slate-500"> ({e.tech.join(', ')})</span> : null}<div>{e.description}</div></div>)}</section>,
    Internships: s.internships?.length > 0 && <section key="in"><H>Internships</H>{s.internships.map((e: any) => <div key={e.id}><b>{e.title}</b> · {e.company} <span className="text-[10px] text-slate-500">{e.start} – {e.end}</span></div>)}</section>,
    Certifications: s.certifications?.length > 0 && <section key="ce"><H>Certifications</H>{s.certifications.map((e: any) => <div key={e.id}>{e.name} — {e.issuer} ({e.year})</div>)}</section>,
    'Website & Social Media': (p.linkedin || p.github || p.portfolio) && <section key="ws"><H>Website & Social Media</H><div>{[p.linkedin, p.github, p.portfolio].filter(Boolean).join(' · ')}</div></section>,
    Languages: s.languages?.length > 0 && <section key="la"><H>Languages</H><p>{s.languages.map((l: any) => `${l.name} (${l.level})`).join(' · ')}</p></section>,
  };
  return (
    <div id="resume-print" className="mx-auto w-full max-w-[794px] rounded-lg bg-white p-8 text-[12px] leading-snug text-slate-800 shadow-card print:shadow-none" style={{ fontFamily: template === 'classic' ? 'Georgia, serif' : 'Inter, system-ui, sans-serif' }}>
      <header className="text-center"><h2 className="text-2xl font-extrabold" style={{ color: accent }}>{p.fullName}</h2><div className="text-[13px] font-medium">{p.headline}</div><div className="mt-0.5 text-[11px] text-slate-500">{[p.email, p.phone, p.location].filter(Boolean).join(' · ')}</div></header>
      {(order || Object.keys(blocks)).filter((k) => k !== 'Header').map((k) => blocks[k] || null)}
    </div>
  );
}
