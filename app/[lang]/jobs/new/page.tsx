import NewJob from '@/components/NewJob';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function NewJobPage({ params }: PageProps<'/[lang]/jobs/new'>) {
  const lang = (await params).lang as Lang;
  const t = await getDictionary(lang);

  return <NewJob lang={lang} title={t.jobs.add} t={t.result} errors={t.errors} generatingLabel={t.form.generating} />;
}
