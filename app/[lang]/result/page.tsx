import ResultView from '@/components/ResultView';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function ResultPage({ params, searchParams }: PageProps<'/[lang]/result'>) {
  const lang = (await params).lang as Lang;
  const { tab, job } = await searchParams;
  const [kk, ru] = await Promise.all([getDictionary('kk'), getDictionary('ru')]);
  const t = lang === 'kk' ? kk : ru;

  return (
    <ResultView
      lang={lang} t={t.result} errors={t.errors} generatingLabel={t.form.generating}
      sections={{ kk: kk.result.sections, ru: ru.result.sections }}
      initialJob={typeof job === 'string' ? job : null} initialTab={job || tab === 'job' ? 'job' : 'portfolio'}
    />
  );
}
