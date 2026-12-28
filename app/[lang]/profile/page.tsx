import ProfileView from '@/components/ProfileView';
import { getDictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

export default async function ProfilePage({ params }: PageProps<'/[lang]/profile'>) {
  const lang = (await params).lang as Lang;
  const t = await getDictionary(lang);

  return <ProfileView lang={lang} t={t.profile} />;
}
