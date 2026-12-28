import JobInterview from '@/components/JobInterview';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function JobInterviewPage({ params }: PageProps<'/[lang]/jobs/[id]/interview'>) {
  const { lang, id } = await params;
  const t = await getDictionary(lang as Lang);

  return <JobInterview lang={lang as Lang} id={id} t={t.result.job} docLangs={t.result.docLangs} errors={t.errors} generatingLabel={t.form.generating} />;
}
