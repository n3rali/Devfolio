import { deflate, fromBase64Url, inflate, toBase64Url } from './bytes';
import { isAiResult, loadStore } from './store';
import { localizedForm } from './localize';
import { DOC_LANGS, type AiResult, type DocLang, type Store } from './types';

const MAX_BYTES = 200_000;

/** The whole portfolio packed into a URL fragment: no server, no database. The phone number is left out on purpose. */
export async function encodeShare(store: Store, ai: AiResult, lang: DocLang): Promise<string> {
  const shown = new Set(ai.projects.map((p) => p.name));
  const data = {
    lang,
    ai: { summary: ai.summary, skills: ai.skills, projects: ai.projects },
    store: {
      version: 1, results: {}, template: store.template,
      form: { ...localizedForm(store.form, ai), phone: '', skills: [], selectedRepos: [] },
      profile: store.profile && { ...store.profile, bio: '', repos: store.profile.repos.filter((r) => shown.has(r.name)).map(({ name, language, stars, url }) => ({ name, language, stars, url })) },
    },
  };
  return toBase64Url(await deflate(JSON.stringify(data)));
}

/** null for anything damaged, oversized or not made by encodeShare. */
export async function decodeShare(hash: string): Promise<{ store: Store; ai: AiResult; lang: DocLang } | null> {
  try {
    const text = await inflate(fromBase64Url(hash), MAX_BYTES);
    if (text === null) return null;
    const d = JSON.parse(text);
    if (!isAiResult(d?.ai) || !DOC_LANGS.includes(d.lang)) return null;
    const store = loadStore(JSON.stringify(d.store));
    return store.form.fullName ? { store, ai: d.ai, lang: d.lang } : null;
  } catch {
    return null;
  }
}
