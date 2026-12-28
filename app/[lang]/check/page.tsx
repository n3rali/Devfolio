import GithubCheck from '@/components/GithubCheck';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function CheckPage({ params }: PageProps<'/[lang]/check'>) {
  const lang = (await params).lang as Lang;
  const t = await getDictionary(lang);

  return <GithubCheck lang={lang} t={t.check} errors={t.errors} loadingLabel={t.form.loading} />;
}
