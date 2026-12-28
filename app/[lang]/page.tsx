import Form from 'next/form';
import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function Landing({ params }: PageProps<'/[lang]'>) {
  const lang = (await params).lang as Lang;
  const t = (await getDictionary(lang)).landing;

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>{t.title}</h1>
          <p className="lead">{t.lead}</p>
          <Form action={`/${lang}/build`} className="start-form">
            <label htmlFor="u">{t.inputLabel}</label>
            <div className="start-row">
              <input id="u" name="u" required placeholder={t.placeholder} autoComplete="off" spellCheck={false} />
              <button type="submit" className="btn btn-filled">{t.start}</button>
            </div>
            <p className="hint">{t.privacy}</p>
          </Form>
        </div>

        <figure className="sample" aria-label={t.sampleLabel}>
          <div className="sample-sheet">
            <p className="sample-name">{t.sample.name}</p>
            <p className="sample-role">{t.sample.role}</p>
            <p>{t.sample.summary}</p>
            <h2>{t.sample.skillsTitle}</h2>
            <ul className="chips">
              {t.sample.skills.map((s) => <li key={s}>{s}</li>)}
            </ul>
            <h2>{t.sample.projectsTitle}</h2>
            <p><strong>{t.sample.project}</strong> {t.sample.projectText}</p>
          </div>
          <figcaption>{t.sampleLabel}</figcaption>
        </figure>
      </section>

      <section className="features">
        <h2>{t.featuresTitle}</h2>
        <ul>
          {t.features.map((f) => (
            <li key={f.title}><h3>{f.title}</h3><p>{f.text}</p></li>
          ))}
        </ul>
        <Link href={`/${lang}/check`} className="btn btn-outlined">{t.checkCta}</Link>
      </section>

      <section className="steps">
        <h2>{t.stepsTitle}</h2>
        <ol>
          {t.steps.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
