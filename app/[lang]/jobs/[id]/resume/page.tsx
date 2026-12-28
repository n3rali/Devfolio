import ResultView from '@/components/ResultView';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function TailoredResumePage({ params }: PageProps<'/[lang]/jobs/[id]/resume'>) {
  const { id, ...p } = await params;
  const lang = p.lang as Lang;
  const [kk, ru] = await Promise.all([getDictionary('kk'), getDictionary('ru')]);
  const t = lang === 'kk' ? kk : ru;

  return (
    <ResultView
      lang={lang} t={t.result} errors={t.errors} generatingLabel={t.form.generating}
      sections={{ kk: kk.result.sections, ru: ru.result.sections }} jobId={id} initialTab="resume"
    />
  );
}
