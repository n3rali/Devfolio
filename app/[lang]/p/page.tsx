import type { Metadata } from 'next';
import SharedView from '@/components/SharedView';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export const metadata: Metadata = { robots: { index: false } };

export default async function SharedPage({ params }: PageProps<'/[lang]/p'>) {
  const lang = (await params).lang as Lang;
  const [kk, ru] = await Promise.all([getDictionary('kk'), getDictionary('ru')]);

  return <SharedView lang={lang} t={(lang === 'kk' ? kk : ru).shared} sections={{ kk: kk.result.sections, ru: ru.result.sections }} />;
}
