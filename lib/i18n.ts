import type { Lang } from './types';
import ru from '@/dictionaries/ru.json';
import kk from '@/dictionaries/kk.json';

export type Dict = typeof ru;

const dictionaries: Record<Lang, Dict> = { ru, kk };

export const LOCALES: Lang[] = ['kk', 'ru'];

export const isLang = (x: string): x is Lang => (LOCALES as string[]).includes(x);

export const getDictionary = async (lang: Lang): Promise<Dict> => dictionaries[lang];
