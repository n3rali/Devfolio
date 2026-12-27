'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { requestAi, type ErrorKey } from '@/lib/requestAi';
import { useStore } from '@/lib/useStore';
import type { Dict } from '@/lib/i18n';
import type { DocLang, Job, Lang } from '@/lib/types';
import MatchDetails from './MatchDetails';
import Progress from './Progress';

const MAX_JOBS = 50;

type Props = {
  lang: Lang; docLang: DocLang; jobId: string | null; onJob: (id: string | null) => void; onTailored: () => void;
  t: Dict['result']['job']; errors: Dict['errors']; generatingLabel: string;
};

export default function JobMatch({ lang, docLang, jobId, onJob, onTailored, t, errors, generatingLabel }: Props) {
  const [{ profile, form, jobs }, update] = useStore();
  const job = jobs.find((j) => j.id === jobId);
  const [text, setText] = useState(job?.text ?? '');
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, startTransition] = useTransition();

  const patch = (id: string, p: Partial<Job>) => update((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...p } : j)) }));

  const compare = () => startTransition(async () => {
    setError(null);
    const match = await requestAi('match', profile, form, docLang, text);
    if (typeof match === 'string') return setError(match);
    const same = jobs.find((j) => j.text === text);
    if (same) patch(same.id, { match });
    else {
      const fresh: Job = { id: crypto.randomUUID(), text, status: 'saved', createdAt: new Date().toISOString(), match };
      update((s) => ({ ...s, jobs: [fresh, ...s.jobs].slice(0, MAX_JOBS) }));
      return onJob(fresh.id);
    }
    onJob(same.id);
  });

  const tailor = () => startTransition(async () => {
    setError(null);
    const ai = await requestAi('tailor', profile, form, docLang, job!.text);
    if (typeof ai === 'string') return setError(ai);
    patch(job!.id, { tailored: { lang: docLang, ai } });
    onTailored();
  });

  const interview = () => startTransition(async () => {
    setError(null);
    const questions = await requestAi('interview', profile, form, docLang, job!.text);
    if (typeof questions === 'string') return setError(questions);
    patch(job!.id, { questions });
  });

  return (
    <div className="job no-print">
      <label className="field">
        {t.label}
        <textarea rows={8} value={text} maxLength={8000} placeholder={t.placeholder} onChange={(e) => { setText(e.target.value); onJob(null); }} />
      </label>
      <p className="hint">{t.hint}</p>
      <button type="button" className="btn btn-filled" onClick={compare} disabled={pending || !text.trim()}>{t.run}</button>
      {error && <p className="error" role="alert">{errors[error]}</p>}
      {pending && <Progress label={generatingLabel} />}
      {job && (
        <>
          <div className="job-actions">
            <button type="button" className="btn btn-filled" onClick={tailor} disabled={pending}>{t.tailor}</button>
            <button type="button" className="btn btn-outlined" onClick={interview} disabled={pending}>{t.interview}</button>
            <Link href={`/${lang}/jobs`} className="btn btn-text">{t.saved}</Link>
          </div>
          <MatchDetails key={job.id} job={job} t={t} />
        </>
      )}
    </div>
  );
}
