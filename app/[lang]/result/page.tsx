import ResultView from '@/components/ResultView';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function ResultPage({ params }: PageProps<'/[lang]/result'>) {
  const lang = (await params).lang as Lang;
  const t = await getDictionary(lang);

  return <ResultView lang={lang} t={t.result} errors={t.errors} generatingLabel={t.form.generating} />;
}
