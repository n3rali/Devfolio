'use client';

import { useEffect, useState } from 'react';
import { requestAi, requestTranslation } from '@/lib/requestAi';
import { useTask } from '@/lib/useTask';
import { runTask } from '@/lib/tasks';
import { anyOf, useJob } from '@/lib/useJob';
import type { Dict } from '@/lib/i18n';
import { DOC_LANGS, type DocLang, type Lang, type MatchResult, type Question } from '@/lib/types';
import Progress from './Progress';

export type JobAnswerProps = { lang: Lang; id: string; t: Dict['result']['job']; docLangs: Dict['result']['docLangs']; errors: Dict['errors']; generatingLabel: string };
type Props = JobAnswerProps & (
  | { kind: 'match'; children: (answer: MatchResult) => React.ReactNode }
  | { kind: 'questions'; children: (answer: Question[]) => React.ReactNode }
);

/** Shows a saved AI answer in the site language, translating it on first view; the reader may pick another language. */
export default function JobAnswer({ lang, id, kind, t, docLangs, errors, generatingLabel, children }: Props) {
  const { store, job, save } = useJob(id);
  const [doc, setDoc] = useState<DocLang>(lang);
  const { pending, error } = useTask(`${kind}:${id}:${doc}`);

  const answer = job?.[kind][doc];
  const source = job && anyOf<MatchResult | Question[]>(job[kind]);
  const translate = !answer && !!source;

  const load = () => runTask(`${kind}:${id}:${doc}`, async () => {
    const r = source ? await requestTranslation(source, doc) : await requestAi('interview', store.profile, store.form, doc, job!.text);
    if (typeof r === 'string') return { error: r };
    save(kind, doc, r);
    return { open: `/jobs/${id}/interview` };
  }, !!source);

  useEffect(() => {
    if (translate && !pending && !error) void load();
  });

  if (!job) return null;
  return (
    <div className="job no-print">
      <label className="template-pick">
        {t.answerLang}
        <select value={doc} onChange={(e) => setDoc(e.target.value as DocLang)}>
          {DOC_LANGS.map((l) => <option key={l} value={l}>{docLangs[l]}</option>)}
        </select>
      </label>
      {!answer && pending && <Progress label={source ? t.translating : generatingLabel} />}
      {!answer && !pending && error && <p className="error" role="alert">{errors[error]}</p>}
      {!answer && !pending && (error || !source) && (
        <div className="empty-state">
          {!source && <p>{t.interviewLead}</p>}
          <button type="button" className="btn btn-filled" onClick={load}>{source ? t.retry : t.makeQuestions}</button>
        </div>
      )}
      {answer && <div className="job-result" lang={doc}>{(children as (a: typeof answer) => React.ReactNode)(answer)}</div>}
    </div>
  );
}
