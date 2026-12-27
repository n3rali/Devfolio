import { isAiResult, loadStore } from './store';
import { localizedForm } from './localize';
import type { AiResult, DocLang, Store } from './types';

const MAX_BYTES = 200_000;
const DOC_LANGS = ['kk', 'ru', 'en'];

const toBase64Url = (b: Uint8Array) => btoa(Array.from(b, (c) => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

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
  const stream = new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return toBase64Url(new Uint8Array(await new Response(stream).arrayBuffer()));
}

/** null for anything damaged, oversized or not made by encodeShare. */
export async function decodeShare(hash: string): Promise<{ store: Store; ai: AiResult; lang: DocLang } | null> {
  try {
    const reader = new Blob([fromBase64Url(hash)]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const decoder = new TextDecoder();
    let text = '';
    for (let size = 0; ;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    const d = JSON.parse(text);
    if (!isAiResult(d?.ai) || !DOC_LANGS.includes(d.lang)) return null;
    const store = loadStore(JSON.stringify(d.store));
    return store.form.fullName ? { store, ai: d.ai, lang: d.lang } : null;
  } catch {
    return null;
  }
}
