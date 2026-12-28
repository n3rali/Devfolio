import { Suspense } from 'react';
import ResultView from '@/components/ResultView';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function ResultPage({ params }: PageProps<'/[lang]/result'>) {
  const lang = (await params).lang as Lang;
  const [kk, ru] = await Promise.all([getDictionary('kk'), getDictionary('ru')]);
  const t = lang === 'kk' ? kk : ru;

  return (
    <Suspense>
      <ResultView
        lang={lang} t={t.result} errors={t.errors} generatingLabel={t.form.generating}
        sections={{ kk: kk.result.sections, ru: ru.result.sections }}
      />
    </Suspense>
  );
}
