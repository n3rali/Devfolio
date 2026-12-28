'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { requestAi, type ErrorKey } from '@/lib/requestAi';
import { useStore } from '@/lib/useStore';
import type { Dict } from '@/lib/i18n';
import type { Job, Lang } from '@/lib/types';
import Progress from './Progress';

const MAX_JOBS = 50;

type Props = { lang: Lang; title: string; t: Dict['result']; errors: Dict['errors']; generatingLabel: string };

export default function NewJob({ lang, title, t, errors, generatingLabel }: Props) {
  const router = useRouter();
  const [{ profile, form, jobs, jobDraft }, update, hydrated] = useStore();
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, startTransition] = useTransition();
  if (!hydrated) return null;

  if (!form.fullName.trim()) {
    return <div className="page empty-state"><p>{t.empty}</p><Link href={`/${lang}`} className="btn btn-filled">{t.toStart}</Link></div>;
  }

  const compare = () => startTransition(async () => {
    setError(null);
    const match = await requestAi('match', profile, form, lang, jobDraft);
    if (typeof match === 'string') return setError(match);
    const same = jobs.find((j) => j.text === jobDraft);
    const job: Job = {
      ...(same ?? { id: crypto.randomUUID(), text: jobDraft, status: 'saved', createdAt: new Date().toISOString(), questions: {}, tailored: {} }),
      match: { [lang]: match },
    };
    update((s) => ({ ...s, jobDraft: '', jobs: [job, ...s.jobs.filter((j) => j.id !== job.id)].slice(0, MAX_JOBS) }));
    router.push(`/${lang}/jobs/${job.id}`);
  });

  return (
    <div className="page job">
      <h1>{title}</h1>
      <label className="field">
        {t.job.label}
        <textarea
          rows={12} value={jobDraft} maxLength={8000} placeholder={t.job.placeholder} disabled={pending}
          onChange={(e) => update((s) => ({ ...s, jobDraft: e.target.value }))}
        />
      </label>
      <p className="hint">{t.job.hint}</p>
      <div className="job-actions">
        <button type="button" className="btn btn-filled" onClick={compare} disabled={pending || !jobDraft.trim()}>{t.job.run}</button>
        <Link href={`/${lang}/jobs`} className="btn btn-text">{t.job.saved}</Link>
      </div>
      {error && <p className="error" role="alert">{errors[error]}</p>}
      {pending && <Progress label={generatingLabel} />}
    </div>
  );
}
