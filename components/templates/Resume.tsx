import { Contacts, Timeline, projectsOf, type TemplateProps } from './shared';

export default function Resume({ profile, form, ai, s }: TemplateProps) {
  return (
    <article className="tpl tpl-resume">
      <header>
        <h1>{form.fullName}</h1>
        {form.title && <p className="t-title">{form.title}</p>}
        <Contacts form={form} />
      </header>
      <section className="t-section"><h2>{s.about}</h2><p>{ai.summary}</p></section>
      <Timeline form={form} s={s} />
      {ai.projects.length > 0 && (
        <section className="t-section">
          <h2>{s.projects}</h2>
          {projectsOf(profile, ai).map((p) => (
            <div key={p.name} className="t-entry">
              <p className="t-entry-head"><strong>{p.name}</strong>{p.repo && <span>{p.repo.url.replace('https://', '')}</span>}</p>
              <p>{p.description}</p>
            </div>
          ))}
        </section>
      )}
      <section className="t-section"><h2>{s.skills}</h2><p>{ai.skills.join(', ')}</p></section>
    </article>
  );
}
