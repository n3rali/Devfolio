import { Suspense } from 'react';
import BuildForm from '@/components/BuildForm';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function BuildPage({ params }: PageProps<'/[lang]/build'>) {
  const lang = (await params).lang as Lang;
  const t = await getDictionary(lang);

  // Suspense lets the page be prerendered: only the browser knows ?u=
  return <Suspense><BuildForm lang={lang} t={t.form} errors={t.errors} /></Suspense>;
}
