'use client';

import Link from 'next/link';
import { useStore } from '@/lib/useStore';
import { JOB_STATUSES, type JobStatus, type Lang } from '@/lib/types';
import type { Dict } from '@/lib/i18n';
import MatchDetails from './MatchDetails';

export default function JobsView({ lang, t, job: tj }: { lang: Lang; t: Dict['jobs']; job: Dict['result']['job'] }) {
  const [{ jobs, results }, update, hydrated] = useStore();
  if (!hydrated) return null;

  const setStatus = (id: string, status: JobStatus) => update((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, status } : j)) }));
  const remove = (id: string) => window.confirm(t.removeConfirm) && update((s) => ({ ...s, jobs: s.jobs.filter((j) => j.id !== id) }));
  const start = Object.keys(results).length ? `/${lang}/result?tab=job` : `/${lang}`;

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
              const name = j.match.title || j.text.slice(0, 60);
              return (
                <li key={j.id}>
                  <div className="job-row">
                    <span className="job-pct">{j.match.score}%</span>
                    <div className="job-name"><strong>{name}</strong><span className="hint">{new Date(j.createdAt).toLocaleDateString('ru-RU')}</span></div>
                    <select aria-label={`${t.statusLabel}: ${name}`} value={j.status} onChange={(e) => setStatus(j.id, e.target.value as JobStatus)}>
                      {JOB_STATUSES.map((s) => <option key={s} value={s}>{t.status[s]}</option>)}
                    </select>
                  </div>
                  <details><summary>{t.details}</summary><MatchDetails job={j} t={tj} /></details>
                  <div className="job-actions">
                    <Link href={`/${lang}/result?job=${j.id}`} className="btn btn-outlined">{t.open}</Link>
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
