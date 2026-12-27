/* eslint-disable @next/next/no-img-element -- GitHub avatar, external host; print needs a plain img */
import { Contacts, Skills, Stack, Timeline, projectsOf, type TemplateProps } from './shared';

export default function PortfolioCards({ profile, form, ai, s }: TemplateProps) {
  return (
    <article className="tpl tpl-cards">
      <header className="t-hero">
        {profile?.avatarUrl && <img src={profile.avatarUrl} alt="" width={96} height={96} />}
        <div>
          <h1>{form.fullName}</h1>
          {form.title && <p className="t-title">{form.title}</p>}
          <Contacts form={form} />
        </div>
      </header>
      <p className="t-summary">{ai.summary}</p>
      <section className="t-section"><h2>{s.skills}</h2><Skills ai={ai} /></section>
      <Stack profile={profile} ai={ai} s={s} />
      {ai.projects.length > 0 && (
        <section className="t-section">
          <h2>{s.projects}</h2>
          <div className="t-grid">
            {projectsOf(profile, ai).map((p) => (
              <div key={p.name} className="t-card">
                <h3>{p.repo ? <a href={p.repo.url}>{p.name}</a> : p.name}</h3>
                <p>{p.description}</p>
                {p.repo?.language && <p className="t-meta">{p.repo.language}{p.repo.stars ? `, ★ ${p.repo.stars}` : ''}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
      <Timeline form={form} s={s} />
    </article>
  );
}
