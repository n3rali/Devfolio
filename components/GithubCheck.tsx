'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { parseGithubInput } from '@/lib/github';
import { requestProfile, type ErrorKey } from '@/lib/requestAi';
import { reviewProfile } from '@/lib/review';
import type { Dict } from '@/lib/i18n';
import type { Lang, Profile } from '@/lib/types';
import Progress from './Progress';

type Props = { lang: Lang; t: Dict['check']; errors: Dict['errors']; loadingLabel: string };

export default function GithubCheck({ lang, t, errors, loadingLabel }: Props) {
  const [user, setUser] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, setPending] = useState(false);
  const started = useRef(false);

  const run = async (raw: string) => {
    setUser(raw);
    setError(null);
    if (!parseGithubInput(raw)) return setError('invalid_input');
    setPending(true);
    const p = await requestProfile(raw);
    setPending(false);
    if (typeof p === 'string') return setError(p);
    setProfile(p);
    // keeps the result on reload and language switch, unless the visitor already left
    if (window.location.pathname.endsWith('/check')) window.history.replaceState(null, '', `?u=${p.login}`);
  };

  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get('u');
    if (started.current || !u) return;
    started.current = true;
    void Promise.resolve(u).then(run);
  });

  const review = profile && reviewProfile(profile);
  const checks = review ? [...review.checks].sort((a, b) => Number(a.ok) - Number(b.ok) || b.weight - a.weight) : [];

  return (
    <div className="page check">
      <h1>{t.title}</h1>
      <p className="lead">{t.lead}</p>
      <form className="start-row" onSubmit={(e) => { e.preventDefault(); run(user); }}>
        <input aria-label={t.input} value={user} onChange={(e) => setUser(e.target.value)} placeholder="github.com/username" spellCheck={false} autoComplete="off" />
        <button className="btn btn-filled" disabled={pending || !user.trim()}>{t.run}</button>
      </form>
      {error && <p className="error" role="alert">{errors[error]}</p>}
      {pending && <Progress label={loadingLabel} />}
      {review && !pending && (
        <div className="job-result" aria-live="polite">
          <p className="job-score"><strong>{review.score}<small>/100</small></strong> @{profile.login}</p>
          <ul className="check-list">
            {checks.map((c) => (
              <li key={c.id} className={c.ok ? 'ok' : 'todo'}>
                <span className="check-mark">{c.ok ? t.ok : `+${c.weight}`}</span>
                <div>
                  <strong>{t.items[c.id].title}</strong>
                  {!c.ok && <p>{t.items[c.id].fix}{c.repos.length > 0 && ` ${c.repos.join(', ')}`}</p>}
                </div>
              </li>
            ))}
          </ul>
          <Link href={`/${lang}/build?u=${encodeURIComponent(profile.login)}`} className="btn btn-filled">{t.next}</Link>
        </div>
      )}
    </div>
  );
}
