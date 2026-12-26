'use client';

import { useState, useTransition } from 'react';
import { requestMatch, type ErrorKey } from '@/lib/requestAi';
import type { Dict } from '@/lib/i18n';
import type { FormData, Lang, MatchResult, Profile } from '@/lib/types';

type Props = {
  lang: Lang; profile: Profile | null; form: FormData;
  t: Dict['result']['job']; errors: Dict['errors']; generatingLabel: string;
};

// shortcut: the vacancy and its result live in component state and vanish on reload; persist in the store if users ask.
export default function JobMatch({ lang, profile, form, t, errors, generatingLabel }: Props) {
  const [job, setJob] = useState('');
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const run = () => startTransition(async () => {
    setError(null);
    setCopied(false);
    const r = await requestMatch(profile, form, lang, job);
    if (typeof r === 'string') return setError(r);
    setResult(r);
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result!.coverLetter);
      setCopied(true);
    } catch {} // clipboard blocked (http, permissions): the letter is still selectable
  };

  return (
    <div className="job no-print">
      <label className="field">
        {t.label}
        <textarea rows={8} value={job} maxLength={8000} placeholder={t.placeholder} onChange={(e) => setJob(e.target.value)} />
      </label>
      <p className="hint">{t.hint}</p>
      <button type="button" className="btn btn-filled" onClick={run} disabled={pending || !job.trim()}>{t.run}</button>
      {error && <p className="error" role="alert">{errors[error]}</p>}
      {pending && (
        <div className="progress" role="status">
          <span className="progress-bar" />
          <p className="hint">{generatingLabel}</p>
        </div>
      )}

      {result && !pending && (
        <div className="job-result" aria-live="polite">
          <p className="job-score"><strong>{result.score}%</strong> {t.score}</p>
          {result.matched.length > 0 && (
            <section><h2>{t.matched}</h2><ul className="chips">{result.matched.map((k) => <li key={k}>{k}</li>)}</ul></section>
          )}
          {result.missing.length > 0 && (
            <section><h2>{t.missing}</h2><ul className="chips chips-missing">{result.missing.map((k) => <li key={k}>{k}</li>)}</ul></section>
          )}
          {result.tips.length > 0 && (
            <section><h2>{t.tips}</h2><ul className="job-tips">{result.tips.map((k) => <li key={k}>{k}</li>)}</ul></section>
          )}
          <section>
            <h2>{t.letter}</h2>
            <p className="job-letter">{result.coverLetter}</p>
            <button type="button" className="btn btn-outlined" onClick={copy}>{copied ? t.copied : t.copy}</button>
          </section>
        </div>
      )}
    </div>
  );
}
