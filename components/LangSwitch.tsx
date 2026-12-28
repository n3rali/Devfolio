'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LOCALES } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

const NAMES: Record<Lang, string> = { kk: 'Қаз', ru: 'Рус' };

export default function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
  const router = useRouter();
  const rest = usePathname().split('/').slice(2).join('/');
  const path = (l: Lang) => `/${l}${rest ? `/${rest}` : ''}`;

  return (
    <nav className="lang-switch" aria-label={label}>
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={path(l)}
          // the open tab, profile or shared portfolio lives in ?query and #hash, which the server-rendered href cannot know
          onNavigate={(e) => {
            e.preventDefault();
            router.push(path(l) + window.location.search + window.location.hash, { scroll: false });
          }}
          lang={l}
          aria-current={l === lang ? 'true' : undefined}
        >
          {NAMES[l]}
        </Link>
      ))}
    </nav>
  );
}
