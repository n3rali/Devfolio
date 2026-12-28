'use client';

import { useState } from 'react';
import type { MatchResult } from '@/lib/types';
import JobAnswer, { type JobAnswerProps } from './JobAnswer';

export default function JobAnalysis(props: JobAnswerProps) {
  const { t } = props;
  return (
    <JobAnswer {...props} kind="match">
      {(match) => (
        <>
          <p className="job-score"><strong>{match.score}%</strong> {t.score}</p>
          {match.matched.length > 0 && (
            <section><h2>{t.matched}</h2><ul className="chips">{match.matched.map((k) => <li key={k}>{k}</li>)}</ul></section>
          )}
          {match.missing.length > 0 && (
            <section><h2>{t.missing}</h2><ul className="chips chips-missing">{match.missing.map((k) => <li key={k}>{k}</li>)}</ul></section>
          )}
          {match.tips.length > 0 && (
            <section><h2>{t.tips}</h2><ul className="job-tips">{match.tips.map((k) => <li key={k}>{k}</li>)}</ul></section>
          )}
          <Letter key={match.coverLetter} match={match} t={t} />
        </>
      )}
    </JobAnswer>
  );
}

function Letter({ match, t }: { match: MatchResult; t: JobAnswerProps['t'] }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(match.coverLetter);
      setCopied(true);
    } catch {} // clipboard blocked (http, permissions): the letter is still selectable
  };
  return (
    <section>
      <h2>{t.letter}</h2>
      <p className="job-letter">{match.coverLetter}</p>
      <button type="button" className="btn btn-outlined" onClick={copy}>{copied ? t.copied : t.copy}</button>
    </section>
  );
}
