import JobShell from '@/components/JobShell';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

// Vacancy ids exist only in the visitor's browser, so they cannot be listed at build time.
export const dynamicParams = true;

export default async function JobLayout({ children, params }: LayoutProps<'/[lang]/jobs/[id]'>) {
  const { lang, id } = await params;
  const t = await getDictionary(lang as Lang);

  return <JobShell lang={lang as Lang} id={id} t={t.result.job}>{children}</JobShell>;
}
