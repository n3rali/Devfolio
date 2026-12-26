'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useStore } from '@/lib/useStore';
import { requestAi, type ErrorKey } from '@/lib/requestAi';
import type { Dict } from '@/lib/i18n';
import type { AiResult, Lang } from '@/lib/types';
import PortfolioMinimal from './templates/PortfolioMinimal';
import PortfolioCards from './templates/PortfolioCards';
import Resume from './templates/Resume';
import HarvardResume from './templates/HarvardResume';
import JobMatch from './JobMatch';

type Props = { lang: Lang; t: Dict['result']; errors: Dict['errors']; generatingLabel: string };

export default function ResultView({ lang, t, errors, generatingLabel }: Props) {
  const [store, update, hydrated] = useStore();
  const [tab, setTab] = useState<'portfolio' | 'resume' | 'job'>('portfolio');
  const [editing, setEditing] = useState(false);
  const [generating, startGenerating] = useTransition();
  const [error, setError] = useState<ErrorKey | null>(null);
  const [generation, setGeneration] = useState(0);
  const ai = store.results[lang];

  const generate = () => startGenerating(async () => {
    setError(null);
    const r = await requestAi(store.profile, store.form, lang);
    if (typeof r === 'string') return setError(r);
    update((s) => ({ ...s, results: { ...s.results, [lang]: r } }));
    setGeneration((g) => g + 1);
  });

  const editAi = (patch: Partial<AiResult>) =>
    update((s) => ({ ...s, results: { ...s.results, [lang]: { ...s.results[lang]!, ...patch } } }));

  if (!hydrated) return null;

  const status = (
    <>
      {error && <p className="error" role="alert">{errors[error]}</p>}
      {generating && (
        <div className="progress" role="status">
          <span className="progress-bar" />
          <p className="hint">{generatingLabel}</p>
        </div>
      )}
    </>
  );

  if (!ai) {
    const hasData = store.form.fullName.trim() !== '';
    return (
      <div className="page empty-state">
        <p>{hasData ? t.noResult : t.empty}</p>
        {hasData ? (
          <button type="button" className="btn btn-filled" onClick={generate} disabled={generating}>{t.generateHere}</button>
        ) : (
          <Link href={`/${lang}`} className="btn btn-filled">{t.toStart}</Link>
        )}
        {status}
      </div>
    );
  }

  const props = { profile: store.profile, form: store.form, ai, s: t.sections };
  const Portfolio = store.template === 'cards' ? PortfolioCards : PortfolioMinimal;

  return (
    <div className="result">
      <div className="toolbar no-print">
        <div className="segmented" role="tablist">
          {(['portfolio', 'resume', 'job'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
              {{ portfolio: t.tabPortfolio, resume: t.tabResume, job: t.job.tab }[k]}
            </button>
          ))}
        </div>
        {tab === 'portfolio' && (
          <label className="template-pick">
            {t.template}
            <select value={store.template} onChange={(e) => update((s) => ({ ...s, template: e.target.value as 'minimal' | 'cards' }))}>
              <option value="minimal">{t.minimal}</option>
              <option value="cards">{t.cards}</option>
            </select>
          </label>
        )}
        {tab === 'resume' && (
          <label className="template-pick">
            {t.template}
            <select value={store.resumeTemplate} onChange={(e) => update((s) => ({ ...s, resumeTemplate: e.target.value as 'modern' | 'harvard' }))}>
              <option value="modern">{t.modern}</option>
              <option value="harvard">{t.harvard}</option>
            </select>
          </label>
        )}
        <div className="toolbar-actions">
          <button type="button" className="btn btn-outlined" aria-pressed={editing} onClick={() => setEditing(!editing)}>{t.editText}</button>
          <Link href={`/${lang}/build`} className="btn btn-outlined">{t.edit}</Link>
          <button type="button" className="btn btn-outlined" onClick={() => window.confirm(t.regenerateConfirm) && generate()} disabled={generating}>{t.regenerate}</button>
          {tab !== 'job' && <button type="button" className="btn btn-filled" onClick={() => window.print()}>{t.download}</button>}
        </div>
      </div>
      <div className="no-print">{status}</div>

      {editing && tab !== 'job' && (
        // key resets the uncontrolled skills input when the language or the generated text changes
        <div className="editor no-print" key={`${lang}-${generation}`}>
          <p className="hint">{t.editHint}</p>
          <label className="field">
            {t.summaryLabel}
            <textarea rows={5} value={ai.summary} onChange={(e) => editAi({ summary: e.target.value })} />
          </label>
          <label className="field">
            {t.skillsLabel}
            <input
              defaultValue={ai.skills.join(', ')}
              onChange={(e) => editAi({ skills: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })}
            />
          </label>
          {ai.projects.map((p, i) => (
            <label className="field" key={p.name}>
              {t.projectLabel}: {p.name}
              <textarea
                rows={3}
                value={p.description}
                onChange={(e) => editAi({ projects: ai.projects.map((q, j) => (j === i ? { ...q, description: e.target.value } : q)) })}
              />
            </label>
          ))}
        </div>
      )}

      {tab === 'job' ? (
        <JobMatch lang={lang} profile={store.profile} form={store.form} t={t.job} errors={errors} generatingLabel={generatingLabel} />
      ) : (
        <div className={tab === 'resume' ? 'sheet' : 'canvas'}>
          {tab !== 'resume' ? <Portfolio {...props} /> : store.resumeTemplate === 'harvard' ? <HarvardResume {...props} /> : <Resume {...props} />}
        </div>
      )}
    </div>
  );
}
