'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { clearNotice, sitePath } from '@/lib/tasks';
import { useTasks } from '@/lib/useTask';
import type { Dict } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

/** Follows AI work after the visitor leaves its page: opens the result if they stayed, otherwise links to it. */
export default function TaskNotice({ lang, t }: { lang: Lang; t: Dict['tasks'] }) {
  const router = useRouter();
  const here = sitePath(usePathname());
  const entries = Object.entries(useTasks());

  useEffect(() => {
    for (const [key, { notice }] of entries) {
      if (!notice || !(notice.go || notice.href === here)) continue;
      clearNotice(key);
      if (notice.go) router.push(`/${lang}${notice.href}`);
    }
  });

  const running = entries.some(([, task]) => task.pending && !task.quiet && task.from !== here);
  return (
    <div className="task-notices no-print" role="status">
      {running && <p className="task-notice"><span className="progress-bar" />{t.running}</p>}
      {entries.map(([key, { notice }]) => notice && !notice.go && (
        <p key={key} className="task-notice">
          {notice.ok ? t.ready : t.failed}
          <Link href={`/${lang}${notice.href}`}>{t.open}</Link>
          <button type="button" className="btn btn-text" onClick={() => clearNotice(key)}>{t.close}</button>
        </p>
      ))}
    </div>
  );
}
