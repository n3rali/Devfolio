'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { parseGithubInput } from '@/lib/github';
import { useStore } from '@/lib/useStore';
import type { Dict } from '@/lib/i18n';
import type { AiResult, FormData, Lang, Profile } from '@/lib/types';

const MAX_REPOS = 6;

type ErrorKey = keyof Dict['errors'];
const GITHUB_ERRORS: Record<string, ErrorKey> = {
  invalid: 'invalid_input', notFound: 'github_not_found', rateLimit: 'github_rate_limit', upstream: 'github_failed',
};
const AI_ERRORS: Record<string, ErrorKey> = { ai: 'ai_failed', config: 'ai_not_configured', invalid: 'bad_request' };

/** Fills only empty fields so manual edits survive a profile reload. */
function prefill(form: FormData, p: Profile): FormData {
  const languages = [...new Set(p.repos.map((r) => r.language).filter((l): l is string => !!l))];
  return {
    ...form,
    fullName: form.fullName || p.name,
    location: form.location || p.location,
    link: form.link || p.blog || `github.com/${p.login}`,
    skills: form.skills.length ? form.skills : languages,
    selectedRepos: p.repos.slice(0, MAX_REPOS).map((r) => r.name),
  };
}

type Props = { lang: Lang; initialUser: string; t: Dict['form']; errors: Dict['errors'] };

export default function BuildForm({ lang, initialUser, t, errors }: Props) {
  const router = useRouter();
  const [store, update, hydrated] = useStore();
  const [user, setUser] = useState(initialUser);
  const [loading, startLoading] = useTransition();
  const [generating, startGenerating] = useTransition();
  const [error, setError] = useState<ErrorKey | null>(null);
  const [skillDraft, setSkillDraft] = useState('');
  const autoLoaded = useRef(false);
  const { form, profile } = store;

  const setForm = (patch: Partial<FormData>) => update((s) => ({ ...s, form: { ...s.form, ...patch } }));

  const loadProfile = (raw: string) => startLoading(async () => {
    setError(null);
    if (!parseGithubInput(raw)) return setError('invalid_input');
    try {
      const res = await fetch(`/api/github?user=${encodeURIComponent(raw)}`);
      const data = await res.json();
      if (!res.ok) return setError(GITHUB_ERRORS[data.error] ?? 'github_failed');
      update((s) => ({ ...s, profile: data as Profile, results: {}, form: prefill(s.form, data as Profile) }));
    } catch {
      setError('network');
    }
  });

  // Auto-load the profile from ?u= once, unless it is the one already saved.
  useEffect(() => {
    if (!hydrated || autoLoaded.current) return;
    autoLoaded.current = true;
    const login = parseGithubInput(initialUser);
    if (initialUser && login?.toLowerCase() !== store.profile?.login.toLowerCase()) loadProfile(initialUser);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once after hydration
  }, [hydrated]);

  const generate = () => startGenerating(async () => {
    setError(null);
    if (!form.fullName.trim()) return setError('bad_request');
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, form, lang }),
      });
      const data = await res.json();
      if (!res.ok) return setError(AI_ERRORS[data.error] ?? 'ai_failed');
      update((s) => ({ ...s, results: { ...s.results, [lang]: data as AiResult } }));
      router.push(`/${lang}/result`);
    } catch {
      setError('network');
    }
  });

  function addSkills(text: string) {
    const fresh = text.split(',').map((s) => s.trim()).filter((s) => s && !form.skills.includes(s));
    if (fresh.length) setForm({ skills: [...form.skills, ...fresh] });
    setSkillDraft('');
  }

  function toggleRepo(name: string) {
    const sel = form.selectedRepos;
    setForm({ selectedRepos: sel.includes(name) ? sel.filter((n) => n !== name) : [...sel, name] });
  }

  function setRow<K extends 'education' | 'experience'>(key: K, i: number, patch: Partial<FormData[K][number]>) {
    setForm({ [key]: form[key].map((row, j) => (j === i ? { ...row, ...patch } : row)) } as Partial<FormData>);
  }
  const removeRow = (key: 'education' | 'experience', i: number) =>
    setForm({ [key]: form[key].filter((_, j) => j !== i) } as Partial<FormData>);

  if (!hydrated) return <div className="page"><p className="hint">{t.loading}</p></div>;

  return (
    <div className="page build">
      <h1>{t.title}</h1>

      <section className="panel" aria-labelledby="gh-title">
        <h2 id="gh-title">{t.githubTitle}</h2>
        <form className="start-row" onSubmit={(e) => { e.preventDefault(); loadProfile(user); }}>
          <input aria-labelledby="gh-title" value={user} onChange={(e) => setUser(e.target.value)} placeholder="github.com/username" spellCheck={false} autoComplete="off" />
          <button className="btn btn-outlined" disabled={loading}>{profile ? t.changeUser : t.load}</button>
        </form>
        {loading && <p className="hint" role="status">{t.loading}</p>}
        {profile && !loading && (
          <div className="gh-card">
            {/* eslint-disable-next-line @next/next/no-img-element -- external avatar, size is tiny */}
            <img src={profile.avatarUrl} alt="" width={48} height={48} />
            <div>
              <strong>{profile.name}</strong>
              <p className="hint">@{profile.login}</p>
            </div>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="about-title">
        <h2 id="about-title">{t.aboutTitle}</h2>
        <div className="grid-2">
          <Field id="fullName" label={t.fullName} value={form.fullName} onChange={(v) => setForm({ fullName: v })} required />
          <Field id="title" label={t.jobTitle} value={form.title} onChange={(v) => setForm({ title: v })} placeholder={t.jobTitlePlaceholder} />
          <Field id="location" label={t.location} value={form.location} onChange={(v) => setForm({ location: v })} />
          <Field id="email" label={t.email} type="email" value={form.email} onChange={(v) => setForm({ email: v })} />
          <Field id="phone" label={t.phone} type="tel" value={form.phone} onChange={(v) => setForm({ phone: v })} />
          <Field id="link" label={t.link} value={form.link} onChange={(v) => setForm({ link: v })} />
        </div>
      </section>

      <section className="panel" aria-labelledby="skills-title">
        <h2 id="skills-title">{t.skillsTitle}</h2>
        {form.skills.length > 0 && (
          <ul className="chips chips-input">
            {form.skills.map((s) => (
              <li key={s}>
                {s}
                <button type="button" aria-label={`${t.remove}: ${s}`} onClick={() => setForm({ skills: form.skills.filter((x) => x !== s) })}>×</button>
              </li>
            ))}
          </ul>
        )}
        <input
          aria-labelledby="skills-title"
          aria-describedby="skills-hint"
          value={skillDraft}
          onChange={(e) => (e.target.value.includes(',') ? addSkills(e.target.value) : setSkillDraft(e.target.value))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkills(skillDraft); } }}
          onBlur={() => addSkills(skillDraft)}
          placeholder="React, PostgreSQL, Docker"
        />
        <p id="skills-hint" className="hint">{t.skillsHint}</p>
      </section>

      <section className="panel" aria-labelledby="edu-title">
        <h2 id="edu-title">{t.educationTitle}</h2>
        {form.education.map((row, i) => (
          <fieldset key={i} className="row-block">
            <legend className="sr-only">{`${t.educationTitle} ${i + 1}`}</legend>
            <div className="grid-3">
              <Field id={`edu-school-${i}`} label={t.school} value={row.school} onChange={(v) => setRow('education', i, { school: v })} />
              <Field id={`edu-degree-${i}`} label={t.degree} value={row.degree} onChange={(v) => setRow('education', i, { degree: v })} />
              <Field id={`edu-years-${i}`} label={t.years} value={row.years} onChange={(v) => setRow('education', i, { years: v })} placeholder="2023–2027" />
            </div>
            <button type="button" className="btn btn-text" onClick={() => removeRow('education', i)}>{t.remove}</button>
          </fieldset>
        ))}
        <button type="button" className="btn btn-outlined" onClick={() => setForm({ education: [...form.education, { school: '', degree: '', years: '' }] })}>
          {t.addEducation}
        </button>
      </section>

      <section className="panel" aria-labelledby="exp-title">
        <h2 id="exp-title">{t.experienceTitle}</h2>
        {form.experience.map((row, i) => (
          <fieldset key={i} className="row-block">
            <legend className="sr-only">{`${t.experienceTitle} ${i + 1}`}</legend>
            <div className="grid-3">
              <Field id={`exp-company-${i}`} label={t.company} value={row.company} onChange={(v) => setRow('experience', i, { company: v })} />
              <Field id={`exp-role-${i}`} label={t.role} value={row.role} onChange={(v) => setRow('experience', i, { role: v })} />
              <Field id={`exp-period-${i}`} label={t.period} value={row.period} onChange={(v) => setRow('experience', i, { period: v })} />
            </div>
            <div className="field">
              <label htmlFor={`exp-desc-${i}`}>{t.description}</label>
              <textarea id={`exp-desc-${i}`} value={row.description} onChange={(e) => setRow('experience', i, { description: e.target.value })} />
            </div>
            <button type="button" className="btn btn-text" onClick={() => removeRow('experience', i)}>{t.remove}</button>
          </fieldset>
        ))}
        <button type="button" className="btn btn-outlined" onClick={() => setForm({ experience: [...form.experience, { company: '', role: '', period: '', description: '' }] })}>
          {t.addExperience}
        </button>
      </section>

      {profile && (
        <section className="panel" aria-labelledby="repos-title">
          <h2 id="repos-title">{t.reposTitle}</h2>
          {profile.repos.length === 0 ? (
            <p className="hint">{t.reposEmpty}</p>
          ) : (
            <>
              <p className="hint">{form.selectedRepos.length >= MAX_REPOS ? t.reposLimit : t.reposHint}</p>
              <ul className="repo-list">
                {profile.repos.map((r) => {
                  const checked = form.selectedRepos.includes(r.name);
                  return (
                    <li key={r.name}>
                      <label>
                        <input type="checkbox" checked={checked} disabled={!checked && form.selectedRepos.length >= MAX_REPOS} onChange={() => toggleRepo(r.name)} />
                        <span className="repo-name">{r.name}</span>
                        <span className="hint">{[r.language, `${r.stars} ${t.stars}`].filter(Boolean).join(', ')}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      )}

      <div className="actions" aria-live="polite">
        {error && <p className="error" role="alert">{errors[error]}</p>}
        {generating && (
          <div className="progress" role="status">
            <span className="progress-bar" />
            <p className="hint">{t.generating}</p>
          </div>
        )}
        <button type="button" className="btn btn-filled btn-big" onClick={generate} disabled={generating || loading}>
          {t.generate}
        </button>
      </div>
    </div>
  );
}

type FieldProps = { id: string; label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean };

function Field({ id, label, value, onChange, type = 'text', placeholder, required }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
    </div>
  );
}
