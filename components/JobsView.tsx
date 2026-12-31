'use client';

import Link from 'next/link';
import { useStore } from '@/lib/useStore';
import { anyOf, jobTitle } from '@/lib/useJob';
import { JOB_STATUSES, type JobStatus, type Lang } from '@/lib/types';
import type { Dict } from '@/lib/i18n';

export default function JobsView({ lang, t }: { lang: Lang; t: Dict['jobs'] }) {
  const [{ jobs }, update, hydrated] = useStore();
  if (!hydrated) return null;

  const setStatus = (id: string, status: JobStatus) => update((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, status } : j)) }));
  const remove = (id: string) => window.confirm(t.removeConfirm) && update((s) => ({ ...s, jobs: s.jobs.filter((j) => j.id !== id), removedJobs: [...s.removedJobs, id] }));
  const start = `/${lang}/jobs/new`;

  return (
    <div className="page jobs">
      <h1>{t.title}</h1>
      <p className="lead">{t.lead}</p>
      {jobs.length === 0 ? (
        <div className="empty-state"><p>{t.empty}</p><Link href={start} className="btn btn-filled">{t.add}</Link></div>
      ) : (
        <>
          <ul className="job-counts">
            {JOB_STATUSES.map((s) => <li key={s}><strong>{jobs.filter((j) => j.status === s).length}</strong>{t.status[s]}</li>)}
          </ul>
          <Link href={start} className="btn btn-filled">{t.add}</Link>
          <ul className="job-list">
            {jobs.map((j) => {
              const name = jobTitle(j, lang);
              return (
                <li key={j.id}>
                  <div className="job-row">
                    <span className="job-pct">{anyOf(j.match)!.score}%</span>
                    <div className="job-name"><strong><Link href={`/${lang}/jobs/${j.id}`}>{name}</Link></strong><span className="hint">{new Date(j.createdAt).toLocaleDateString('ru-RU')}</span></div>
                    <select aria-label={`${t.statusLabel}: ${name}`} value={j.status} onChange={(e) => setStatus(j.id, e.target.value as JobStatus)}>
                      {JOB_STATUSES.map((s) => <option key={s} value={s}>{t.status[s]}</option>)}
                    </select>
                  </div>
                  <div className="job-actions">
                    <Link href={`/${lang}/jobs/${j.id}`} className="btn btn-outlined">{t.open}</Link>
                    <button type="button" className="btn btn-text" onClick={() => remove(j.id)}>{t.remove}</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
