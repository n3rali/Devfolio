import GithubCheck from '@/components/GithubCheck';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function CheckPage({ params, searchParams }: PageProps<'/[lang]/check'>) {
  const lang = (await params).lang as Lang;
  const u = (await searchParams).u;
  const t = await getDictionary(lang);

  return <GithubCheck lang={lang} initialUser={typeof u === 'string' ? u : ''} t={t.check} errors={t.errors} loadingLabel={t.form.loading} />;
}
