import JobAnalysis from '@/components/JobAnalysis';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function JobAnalysisPage({ params }: PageProps<'/[lang]/jobs/[id]'>) {
  const { lang, id } = await params;
  const t = await getDictionary(lang as Lang);

  return <JobAnalysis lang={lang as Lang} id={id} t={t.result.job} docLangs={t.result.docLangs} errors={t.errors} generatingLabel={t.form.generating} />;
}
