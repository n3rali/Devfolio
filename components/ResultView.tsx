'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { useStore } from '@/lib/useStore';
import { download, toMarkdown, toWordHtml } from '@/lib/export';
import { localizedForm } from '@/lib/localize';
import { requestAi, type ErrorKey } from '@/lib/requestAi';
import { sectionsFor } from '@/lib/sections';
import { encodeShare } from '@/lib/share';
import type { Dict } from '@/lib/i18n';
import type { AiResult, DocLang, Lang } from '@/lib/types';
import PortfolioMinimal from './templates/PortfolioMinimal';
import PortfolioCards from './templates/PortfolioCards';
import Resume from './templates/Resume';
import HarvardResume from './templates/HarvardResume';
import JobMatch from './JobMatch';
import Progress from './Progress';

type Tab = 'portfolio' | 'resume' | 'job';
type Props = {
  lang: Lang; t: Dict['result']; errors: Dict['errors']; generatingLabel: string;
  sections: Record<Lang, Dict['result']['sections']>; initialJob: string | null; initialTab: Tab;
};

export default function ResultView({ lang, t, errors, generatingLabel, sections, initialJob, initialTab }: Props) {
  const [store, update, hydrated] = useStore();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [picked, setPicked] = useState<DocLang>(lang);
  const [jobId, setJobId] = useState(initialJob);
  const [showTailored, setShowTailored] = useState(false);
  const [editing, setEditing] = useState(false);
  const [generating, startGenerating] = useTransition();
  const [error, setError] = useState<ErrorKey | null>(null);
  const [generation, setGeneration] = useState(0);
  const [shareUrl, setShareUrl] = useState('');
  const paper = useRef<HTMLDivElement>(null);

  const job = store.jobs.find((j) => j.id === jobId);
  const tailored = showTailored ? job?.tailored : undefined;
  const docLang = tailored?.lang ?? picked;
  const ai = tailored?.ai ?? store.results[docLang];

  const saveAi = (next: AiResult) => update((s) => (tailored
    ? { ...s, jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, tailored: { lang: docLang, ai: next } } : j)) }
    : { ...s, results: { ...s.results, [docLang]: next } }));
  const editAi = (patch: Partial<AiResult>) => saveAi({ ...ai!, ...patch });

  const generate = () => startGenerating(async () => {
    setError(null);
    const r = await requestAi(tailored ? 'tailor' : 'resume', store.profile, store.form, docLang, tailored && job?.text);
    if (typeof r === 'string') return setError(r);
    saveAi(r);
    setGeneration((g) => g + 1);
  });

  const share = async () => {
    const url = `${window.location.origin}/${lang}/p#${await encodeShare(store, ai!, docLang)}`;
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
    } catch {} // clipboard blocked: the link is shown in a field to copy by hand
  };

  if (!hydrated) return null;

  const status = (
    <>
      {error && <p className="error" role="alert">{errors[error]}</p>}
      {generating && <Progress label={generatingLabel} />}
    </>
  );

  if (!store.form.fullName.trim()) {
    return (
      <div className="page empty-state">
        <p>{t.empty}</p>
        <Link href={`/${lang}`} className="btn btn-filled">{t.toStart}</Link>
      </div>
    );
  }

  const props = ai && { profile: store.profile, form: localizedForm(store.form, ai), ai, s: sectionsFor(docLang, sections) };
  const Portfolio = store.template === 'cards' ? PortfolioCards : PortfolioMinimal;
  const fileName = store.form.fullName.trim().replace(/\s+/g, '_');

  return (
    <div className="result">
      <div className="toolbar no-print">
        <div className="segmented" role="tablist">
          {(['portfolio', 'resume', 'job'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setShareUrl(''); }}>
              {{ portfolio: t.tabPortfolio, resume: t.tabResume, job: t.job.tab }[k]}
            </button>
          ))}
        </div>
        {tab === 'portfolio' && (
          <label className="template-pick">
            {t.template}
            <select value={store.template} onChange={(e) => update((s) => ({ ...s, template: e.target.value as 'minimal' | 'cards' }))}>
              <option value="minimal">{t.minimal}</option>
              <option value="cards">{t.cards}</option>
            </select>
          </label>
        )}
        {tab === 'resume' && (
          <label className="template-pick">
            {t.template}
            <select value={store.resumeTemplate} onChange={(e) => update((s) => ({ ...s, resumeTemplate: e.target.value as 'modern' | 'harvard' }))}>
              <option value="modern">{t.modern}</option>
              <option value="harvard">{t.harvard}</option>
            </select>
          </label>
        )}
        <label className="template-pick">
          {t.docLang}
          <select value={docLang} disabled={!!tailored} onChange={(e) => { setPicked(e.target.value as DocLang); setShareUrl(''); }}>
            {(['kk', 'ru', 'en'] as const).map((l) => <option key={l} value={l}>{t.docLangs[l]}</option>)}
          </select>
        </label>
        <div className="toolbar-actions">
          <Link href={`/${lang}/build`} className="btn btn-outlined">{t.edit}</Link>
          {props && tab !== 'job' && (
            <>
              <button type="button" className="btn btn-outlined" aria-pressed={editing} onClick={() => setEditing(!editing)}>{t.editText}</button>
              <button type="button" className="btn btn-outlined" onClick={() => window.confirm(t.regenerateConfirm) && generate()} disabled={generating}>{t.regenerate}</button>
              {tab === 'portfolio' ? (
                <>
                  <button type="button" className="btn btn-outlined" onClick={() => download('README.md', toMarkdown(props), 'text/markdown')} title={t.readmeHint}>README.md</button>
                  <button type="button" className="btn btn-outlined" onClick={share}>{t.share}</button>
                </>
              ) : (
                <button type="button" className="btn btn-outlined" onClick={() => download(`${fileName}.doc`, toWordHtml(paper.current!.innerHTML, props.form.fullName), 'application/msword')}>Word</button>
              )}
              <button type="button" className="btn btn-filled" onClick={() => window.print()}>{t.download}</button>
            </>
          )}
        </div>
      </div>
      <div className="no-print">{status}</div>
      {tailored && tab !== 'job' && (
        <p className="notice no-print">
          {t.tailoredFor} <strong>{job!.match.title}</strong>
          <button type="button" className="btn btn-text" onClick={() => setShowTailored(false)}>{t.showOriginal}</button>
        </p>
      )}
      {shareUrl && tab === 'portfolio' && (
        <label className="notice field no-print">
          {t.shareReady}
          <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
          <span className="hint">{t.shareHint}</span>
        </label>
      )}

      {editing && ai && tab !== 'job' && (
        // key resets the uncontrolled skills input when the language or the generated text changes
        <div className="editor no-print" key={`${docLang}-${tailored ? jobId : ''}-${generation}`}>
          <p className="hint">{t.editHint}</p>
          {docLang === 'en' && ai.localized && (
            <label className="field">
              {t.nameLabel}
              <input value={ai.localized.form.fullName} onChange={(e) => editAi({ localized: { ...ai.localized!, form: { ...ai.localized!.form, fullName: e.target.value } } })} />
            </label>
          )}
          <label className="field">
            {t.summaryLabel}
            <textarea rows={5} value={ai.summary} onChange={(e) => editAi({ summary: e.target.value })} />
          </label>
          <label className="field">
            {t.skillsLabel}
            <input
              defaultValue={ai.skills.join(', ')}
              onChange={(e) => editAi({ skills: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })}
            />
          </label>
          {ai.projects.map((p, i) => (
            <label className="field" key={p.name}>
              {t.projectLabel}: {p.name}
              <textarea
                rows={3}
                value={p.description}
                onChange={(e) => editAi({ projects: ai.projects.map((q, j) => (j === i ? { ...q, description: e.target.value } : q)) })}
              />
            </label>
          ))}
        </div>
      )}

      {tab === 'job' ? (
        <JobMatch
          key={initialJob} lang={lang} docLang={picked} jobId={jobId} onJob={(id) => { setJobId(id); setShowTailored(false); }}
          onTailored={() => { setShowTailored(true); setTab('resume'); }}
          t={t.job} errors={errors} generatingLabel={generatingLabel}
        />
      ) : props ? (
        <div className={tab === 'resume' ? 'sheet' : 'canvas'} ref={paper} lang={docLang}>
          {tab !== 'resume' ? <Portfolio {...props} /> : store.resumeTemplate === 'harvard' ? <HarvardResume {...props} /> : <Resume {...props} />}
        </div>
      ) : (
        <div className="empty-state no-print">
          <p>{t.noResult}</p>
          <button type="button" className="btn btn-filled" onClick={generate} disabled={generating}>{t.generateIn[docLang]}</button>
        </div>
      )}
    </div>
  );
}
