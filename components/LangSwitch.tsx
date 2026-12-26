'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LOCALES } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

const NAMES: Record<Lang, string> = { kk: 'Қаз', ru: 'Рус' };

export default function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
  const rest = usePathname().split('/').slice(2).join('/');

  return (
    <nav className="lang-switch" aria-label={label}>
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ''}`}
          lang={l}
          aria-current={l === lang ? 'true' : undefined}
        >
          {NAMES[l]}
        </Link>
      ))}
    </nav>
  );
}
