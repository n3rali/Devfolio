import { Contacts, Skills, Stack, Timeline, projectsOf, type TemplateProps } from './shared';

export default function PortfolioMinimal({ profile, form, ai, s }: TemplateProps) {
  return (
    <article className="tpl tpl-minimal">
      <header>
        <h1>{form.fullName}</h1>
        {form.title && <p className="t-title">{form.title}</p>}
        <Contacts form={form} />
      </header>
      <p className="t-summary">{ai.summary}</p>
      {ai.projects.length > 0 && (
        <section className="t-section">
          <h2>{s.projects}</h2>
          <ol className="t-projects">
            {projectsOf(profile, ai).map((p) => (
              <li key={p.name}>
                <h3>{p.repo ? <a href={p.repo.url}>{p.name}</a> : p.name}</h3>
                <p>{p.description}</p>
                {p.repo && <p className="t-meta">{[p.repo.language, p.repo.stars ? `★ ${p.repo.stars}` : ''].filter(Boolean).join(', ')}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className="t-section"><h2>{s.skills}</h2><Skills ai={ai} /></section>
      <Stack profile={profile} ai={ai} s={s} />
      <Timeline form={form} s={s} />
    </article>
  );
}
