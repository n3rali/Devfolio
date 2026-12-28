import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Golos_Text, Onest } from 'next/font/google';
import { notFound } from 'next/navigation';
import LangSwitch from '@/components/LangSwitch';
import TaskNotice from '@/components/TaskNotice';
import SyncAgent from '@/components/SyncAgent';
import { getDictionary, isLang, LOCALES } from '@/lib/i18n';
import '../globals.css';

const body = Golos_Text({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], variable: '--font-body' });
const display = Onest({ subsets: ['latin', 'cyrillic', 'cyrillic-ext'], variable: '--font-display' });

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = await getDictionary(lang);
  return { title: t.meta.title, description: t.meta.description };
}

export default async function LangLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <html lang={lang} className={`${body.variable} ${display.variable}`}>
      <body>
        <header className="site-header no-print">
          <Link href={`/${lang}`} className="brand" aria-label={t.header.home}>
            <Image src="/mark.png" alt="" width={36} height={36} priority />
            <span>Devfolio</span>
          </Link>
          <nav className="site-nav" aria-label={t.header.nav}>
            <Link href={`/${lang}/check`}>{t.header.check}</Link>
            <Link href={`/${lang}/jobs`}>{t.header.jobs}</Link>
            <Link href={`/${lang}/profile`}>{t.header.profile}</Link>
          </nav>
          <LangSwitch lang={lang} label={t.header.lang} />
        </header>
        <main>{children}</main>
        <TaskNotice lang={lang} t={t.tasks} />
        <SyncAgent />
      </body>
    </html>
  );
}
