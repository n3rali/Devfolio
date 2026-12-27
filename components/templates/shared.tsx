import type { Dict } from '@/lib/i18n';
import type { AiResult, FormData, Profile, Repo } from '@/lib/types';

export type TemplateProps = { profile: Profile | null; form: FormData; ai: AiResult; s: Dict['result']['sections'] };

/** AI project texts joined with the GitHub facts (url, language, stars) they describe. */
export const projectsOf = (profile: Profile | null, ai: AiResult) =>
  ai.projects.map((p) => ({ ...p, repo: profile?.repos.find((r) => r.name === p.name) as Repo | undefined }));

const href = (v: string) => (/^https?:\/\//.test(v) ? v : v.startsWith('@') ? `https://t.me/${v.slice(1)}` : `https://${v}`);

export function Contacts({ form }: { form: FormData }) {
  return (
    <ul className="t-contacts">
      {form.location && <li>{form.location}</li>}
      {form.email && <li><a href={`mailto:${form.email}`}>{form.email}</a></li>}
      {form.phone && <li><a href={`tel:${form.phone.replace(/[^\d+]/g, '')}`}>{form.phone}</a></li>}
      {form.link && <li><a href={href(form.link)}>{form.link}</a></li>}
    </ul>
  );
}

/** Certificates and spoken languages, shared by every template. */
export function Extras({ form, s, className = 't-section' }: Pick<TemplateProps, 'form' | 's'> & { className?: string }) {
  const certs = form.certificates.filter((c) => c.name);
  const langs = form.languages.filter((l) => l.name);
  return (
    <>
      {certs.length > 0 && (
        <section className={className}>
          <h2>{s.certificates}</h2>
          {certs.map((c, i) => <p key={i} className="t-entry">{[c.name, c.issuer, c.year].filter(Boolean).join(', ')}</p>)}
        </section>
      )}
      {langs.length > 0 && (
        <section className={className}>
          <h2>{s.languages}</h2>
          <p>{langs.map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(', ')}</p>
        </section>
      )}
    </>
  );
}

export function Timeline({ form, s }: Pick<TemplateProps, 'form' | 's'>) {
  const exp = form.experience.filter((e) => e.company || e.role);
  const edu = form.education.filter((e) => e.school);
  return (
    <>
      {exp.length > 0 && (
        <section className="t-section">
          <h2>{s.experience}</h2>
          {exp.map((e, i) => (
            <div key={i} className="t-entry">
              <p className="t-entry-head"><span><strong>{e.role}</strong>{e.role && e.company && ', '}{e.company}</span><span>{e.period}</span></p>
              {e.description && <p>{e.description}</p>}
            </div>
          ))}
        </section>
      )}
      {edu.length > 0 && (
        <section className="t-section">
          <h2>{s.education}</h2>
          {edu.map((e, i) => (
            <div key={i} className="t-entry">
              <p className="t-entry-head"><strong>{e.school}</strong><span>{e.years}</span></p>
              {e.degree && <p>{e.degree}</p>}
            </div>
          ))}
        </section>
      )}
      <Extras form={form} s={s} />
    </>
  );
}

/** Share of programming languages across the projects shown, as a labelled bar. */
export function Stack({ profile, ai, s }: Pick<TemplateProps, 'profile' | 'ai' | 's'>) {
  const counts = new Map<string, number>();
  for (const { repo } of projectsOf(profile, ai)) if (repo?.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (counts.size < 2) return null;
  const parts = [...counts].sort((a, b) => b[1] - a[1]);
  return (
    <section className="t-section">
      <h2>{s.stack}</h2>
      <div className="t-stack" aria-hidden="true">{parts.map(([name, n]) => <span key={name} style={{ flexGrow: n }} />)}</div>
      <ul className="t-stack-legend">{parts.map(([name, n]) => <li key={name}>{name} {Math.round((100 * n) / total)}%</li>)}</ul>
    </section>
  );
}

export const Skills = ({ ai }: { ai: AiResult }) => (
  <ul className="chips">{ai.skills.map((k) => <li key={k}>{k}</li>)}</ul>
);
