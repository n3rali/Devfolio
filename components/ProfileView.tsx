'use client';

import { useState, useSyncExternalStore } from 'react';
import { download } from '@/lib/export';
import { loadStore } from '@/lib/store';
import { hasData, parseCode } from '@/lib/sync';
import { createProfile, deleteProfile, getSync, joinProfile, leaveProfile, subscribeSync, type SyncState } from '@/lib/syncClient';
import { useStore } from '@/lib/useStore';
import type { Dict } from '@/lib/i18n';
import type { Lang } from '@/lib/types';

type Message = 'invalid' | 'notFound' | 'wrong' | 'removeFailed' | 'badFile' | 'imported';
const OFF: SyncState = { code: null, state: 'off', savedAt: null };

export default function ProfileView({ lang, t }: { lang: Lang; t: Dict['profile'] }) {
  const sync = useSyncExternalStore(subscribeSync, getSync, () => OFF);
  const [store, update, hydrated] = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  if (!hydrated) return null;

  const fromLink = parseCode(window.location.hash);
  const link = sync.code && `${window.location.origin}/${lang}/profile#${sync.code}`;
  const clearHash = () => window.history.replaceState(null, '', window.location.pathname);

  const act = async (fn: () => Promise<Message | null | void>) => {
    setBusy(true);
    setMessage(null);
    setMessage((await fn()) ?? null);
    setBusy(false);
  };

  const copy = async (what: 'code' | 'link', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {} // clipboard blocked: the code is on screen to copy by hand
  };

  const join = (form: FormData) => act(async () => {
    const code = parseCode(String(form.get('code') ?? ''));
    if (!code) return 'invalid';
    const r = await joinProfile(code, form.get('keep') === 'on');
    if (r !== 'ok') return r === 'notFound' ? 'notFound' : 'wrong';
    clearHash();
  });

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    const s = loadStore(await file.text().catch(() => ''));
    if (!hasData(s)) return setMessage('badFile');
    if (!window.confirm(t.importConfirm)) return;
    update(() => s);
    setMessage('imported');
  };

  const status = { off: '', gone: '', saving: t.saving, error: t.error, saved: t.saved }[sync.state];
  const time = sync.savedAt && new Date(sync.savedAt).toLocaleTimeString(lang === 'kk' ? 'kk-KZ' : 'ru-RU', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="page profile">
      <h1>{t.title}</h1>
      <p className="lead">{t.lead}</p>

      {sync.code ? (
        <section className="panel" aria-labelledby="code-title">
          <p className="profile-status" role="status">{t.on} <span>{status}{sync.state === 'saved' && time ? ` ${time}` : ''}</span></p>
          <h2 id="code-title">{t.codeTitle}</h2>
          <p className="profile-code">{sync.code}</p>
          <p className="hint">{t.codeWarn}</p>
          <div className="job-actions">
            <button type="button" className="btn btn-filled" onClick={() => copy('code', sync.code!)}>{copied === 'code' ? t.copied : t.copyCode}</button>
            <button type="button" className="btn btn-outlined" onClick={() => copy('link', link!)}>{copied === 'link' ? t.copied : t.copyLink}</button>
          </div>
          <div className="job-actions profile-danger">
            <button type="button" className="btn btn-text" onClick={() => window.confirm(t.leaveConfirm) && leaveProfile(true)}>{t.leave}</button>
            <button type="button" className="btn btn-text" disabled={busy} onClick={() => window.confirm(t.removeConfirm) && act(async () => ((await deleteProfile()) ? null : 'removeFailed'))}>{t.remove}</button>
          </div>
        </section>
      ) : (
        <>
          {sync.state === 'gone' && <p className="notice">{t.gone}</p>}
          <section className="panel" aria-labelledby="new-title">
            <h2 id="new-title">{t.createTitle}</h2>
            <p>{t.createText}</p>
            <button type="button" className="btn btn-filled" disabled={busy} onClick={() => act(async () => { await createProfile(); clearHash(); })}>{t.create}</button>
          </section>
          <form className="panel" aria-labelledby="join-title" action={join}>
            <h2 id="join-title">{t.joinTitle}</h2>
            <label className="field">
              {t.joinLabel}
              <input name="code" defaultValue={fromLink ?? ''} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autoComplete="off" spellCheck={false} required />
            </label>
            {hasData(store) && (
              <label className="check-row"><input type="checkbox" name="keep" defaultChecked /> {t.keepLocal}</label>
            )}
            <button className="btn btn-outlined" disabled={busy}>{t.join}</button>
          </form>
        </>
      )}

      {message && <p className={message === 'imported' ? 'notice' : 'error'} role="alert">{t.messages[message]}</p>}

      <section className="panel" aria-labelledby="backup-title">
        <h2 id="backup-title">{t.backupTitle}</h2>
        <p>{t.backupText}</p>
        <div className="job-actions">
          <button type="button" className="btn btn-outlined" disabled={!hasData(store)} onClick={() => download(`devfolio-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(store, null, 1), 'application/json')}>{t.exportFile}</button>
          <label className="btn btn-outlined">
            {t.importFile}
            <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
      </section>
    </div>
  );
}
