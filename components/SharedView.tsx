'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { sectionsFor } from '@/lib/sections';
import { decodeShare } from '@/lib/share';
import type { Dict } from '@/lib/i18n';
import type { Lang } from '@/lib/types';
import PortfolioCards from './templates/PortfolioCards';
import PortfolioMinimal from './templates/PortfolioMinimal';

export default function SharedView({ lang, t, sections }: { lang: Lang; t: Dict['shared']; sections: Record<Lang, Dict['result']['sections']> }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof decodeShare>> | undefined>(undefined);

  useEffect(() => {
    const read = () => void decodeShare(window.location.hash.slice(1)).then(setData);
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  if (data === undefined) return null;
  if (!data) return <div className="page empty-state"><p>{t.broken}</p><Link href={`/${lang}`} className="btn btn-filled">{t.make}</Link></div>;

  const Portfolio = data.store.template === 'cards' ? PortfolioCards : PortfolioMinimal;
  return (
    <div className="result">
      <div className="canvas" lang={data.lang}>
        <Portfolio profile={data.store.profile} form={data.store.form} ai={data.ai} s={sectionsFor(data.lang, sections)} />
      </div>
      <p className="shared-note no-print">{t.note} <Link href={`/${lang}`}>{t.make}</Link></p>
    </div>
  );
}
