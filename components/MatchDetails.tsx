'use client';

import { useState } from 'react';
import type { Dict } from '@/lib/i18n';
import type { Job } from '@/lib/types';

/** Everything known about one saved vacancy: score, gaps, tips, letter, interview questions. */
export default function MatchDetails({ job: { match, questions }, t }: { job: Job; t: Dict['result']['job'] }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(match.coverLetter);
      setCopied(true);
    } catch {} // clipboard blocked (http, permissions): the letter is still selectable
  };

  return (
    <div className="job-result">
      {match.title && <h2 className="job-title">{match.title}</h2>}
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
      <section>
        <h2>{t.letter}</h2>
        <p className="job-letter">{match.coverLetter}</p>
        <button type="button" className="btn btn-outlined" onClick={copy}>{copied ? t.copied : t.copy}</button>
      </section>
      {questions && (
        <section>
          <h2>{t.questions}</h2>
          <ol className="job-questions">
            {questions.map((q) => (
              <li key={q.question}><details><summary>{q.question}</summary><p>{q.hint}</p></details></li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
