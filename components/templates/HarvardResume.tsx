import { PT_Serif } from 'next/font/google';
import { Contacts, Extras, projectsOf, type TemplateProps } from './shared';

// Harvard CVs are set in a classic serif; PT Serif covers Kazakh Cyrillic.
const serif = PT_Serif({ weight: ['400', '700'], style: ['normal', 'italic'], subsets: ['latin', 'cyrillic', 'cyrillic-ext'], preload: false });

const bullets = (text: string) => text.split(/\n+/).map((l) => l.replace(/^[-•]\s*/, '').trim()).filter(Boolean);

export default function HarvardResume({ profile, form, ai, s }: TemplateProps) {
  const edu = form.education.filter((e) => e.school);
  const exp = form.experience.filter((e) => e.company || e.role);
  return (
    <article className={`tpl tpl-harvard ${serif.className}`}>
      <header>
        <h1>{form.fullName}</h1>
        <Contacts form={form} />
      </header>
      {ai.summary && <section><h2>{s.about}</h2><p>{ai.summary}</p></section>}
      {edu.length > 0 && (
        <section>
          <h2>{s.education}</h2>
          {edu.map((e, i) => (
            <div key={i} className="h-entry">
              <p className="h-row"><strong>{e.school}</strong><span>{e.years}</span></p>
              {e.degree && <p><em>{e.degree}</em></p>}
            </div>
          ))}
        </section>
      )}
      {exp.length > 0 && (
        <section>
          <h2>{s.experience}</h2>
          {exp.map((e, i) => (
            <div key={i} className="h-entry">
              <p className="h-row"><strong>{e.company}</strong><span>{e.period}</span></p>
              {e.role && <p><em>{e.role}</em></p>}
              {e.description && <ul>{bullets(e.description).map((b, j) => <li key={j}>{b}</li>)}</ul>}
            </div>
          ))}
        </section>
      )}
      {ai.projects.length > 0 && (
        <section>
          <h2>{s.projects}</h2>
          {projectsOf(profile, ai).map((p) => (
            <div key={p.name} className="h-entry">
              <p className="h-row"><strong>{p.name}</strong>{p.repo?.language && <span>{p.repo.language}</span>}</p>
              <ul><li>{p.description}</li></ul>
            </div>
          ))}
        </section>
      )}
      {ai.skills.length > 0 && <section><h2>{s.skills}</h2><p>{ai.skills.join(', ')}</p></section>}
      <Extras form={form} s={s} className="" />
    </article>
  );
}
