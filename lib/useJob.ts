'use client';

import { useStore } from './useStore';
import type { DocLang, Job } from './types';

type Answers = Pick<Job, 'match' | 'questions' | 'tailored'>;

/** The first saved language version; used until the requested one exists. */
export const anyOf = <T,>(versions: Partial<Record<DocLang, T>>): T | undefined => Object.values(versions)[0];

export const jobTitle = (job: Job, lang: DocLang) => (job.match[lang] ?? anyOf(job.match))?.title || job.text.slice(0, 60);

/** One saved vacancy plus a setter for a single language version of one of its answers. */
export function useJob(id: string) {
  const [store, update, hydrated] = useStore();
  const save = <K extends keyof Answers>(key: K, lang: DocLang, value: NonNullable<Answers[K][DocLang]>) =>
    update((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, [key]: { ...j[key], [lang]: value } } : j)) }));
  return { store, hydrated, job: store.jobs.find((j) => j.id === id), save };
}
