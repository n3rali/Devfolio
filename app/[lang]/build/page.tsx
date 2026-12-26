import BuildForm from '@/components/BuildForm';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function BuildPage({ params, searchParams }: PageProps<'/[lang]/build'>) {
  const lang = (await params).lang as Lang;
  const u = (await searchParams).u;
  const t = await getDictionary(lang);

  return <BuildForm lang={lang} initialUser={typeof u === 'string' ? u : ''} t={t.form} errors={t.errors} />;
}
