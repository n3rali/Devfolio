'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { jobTitle, useJob } from '@/lib/useJob';
import type { Dict } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

type Props = { lang: Lang; id: string; t: Dict['result']['job']; children: React.ReactNode };

/** Header shared by the pages of one vacancy: its title and links between them. */
export default function JobShell({ lang, id, t, children }: Props) {
  const { job, hydrated } = useJob(id);
  const segment = useSelectedLayoutSegment();
  if (!hydrated) return null;

  const all = <Link href={`/${lang}/jobs`} className="btn btn-outlined">{t.saved}</Link>;
  if (!job) return <div className="page empty-state"><p>{t.notFound}</p>{all}</div>;

  const pages = [[null, t.analysis], ['resume', t.tailor], ['interview', t.interview]] as const;
  return (
    <div className="job-page">
      <div className="job-head no-print">
        <h1>{jobTitle(job, lang)}</h1>
        {all}
      </div>
      <nav className="job-nav no-print" aria-label={jobTitle(job, lang)}>
        {pages.map(([page, label]) => (
          <Link key={label} href={`/${lang}/jobs/${id}${page ? `/${page}` : ''}`} prefetch aria-current={segment === page ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
