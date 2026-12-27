import JobsView from '@/components/JobsView';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function JobsPage({ params }: PageProps<'/[lang]/jobs'>) {
  const lang = (await params).lang as Lang;
  const t = await getDictionary(lang);

  return <JobsView lang={lang} t={t.jobs} job={t.result.job} />;
}
