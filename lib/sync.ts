import { deflate, fromBase64Url, inflate, toBase64Url } from './bytes';
import { loadStore } from './store';
import type { Store } from './types';

// Crockford base32: no I, L, O, U, so a code read aloud or copied by hand survives.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 24; // 120 random bits
const MAX_BYTES = 2_000_000;

export const formatCode = (raw: string) => raw.match(/.{4}/g)!.join('-');

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
  return formatCode(Array.from(bytes, (b) => ALPHABET[b & 31]).join(''));
}

/** Normalises what a person typed or pasted (even the whole link); null if it is not a recovery code. */
export function parseCode(input: string): string | null {
  const raw = input.split('#').pop()!.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return raw.length === LENGTH && [...raw].every((c) => ALPHABET.includes(c)) ? formatCode(raw) : null;
}

const hash = async (label: string, code: string) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`devfolio:${label}:${code}`)));

/**
 * The server sees only id; the key never leaves the browser, so stored profiles are unreadable without the code.
 * 120 random bits make a slow key-derivation function unnecessary.
 */
export async function syncKeys(code: string): Promise<{ id: string; key: CryptoKey }> {
  const id = Array.from((await hash('id', code)).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', await hash('key', code), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { id, key };
}

export async function sealStore(store: Store, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await deflate(JSON.stringify(store))));
  const out = new Uint8Array(iv.length + data.length);
  out.set(iv);
  out.set(data, iv.length);
  return toBase64Url(out);
}

/** null for a wrong code or damaged data. */
export async function openStore(sealed: string, key: CryptoKey): Promise<Store | null> {
  try {
    const bytes = fromBase64Url(sealed);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
    const text = await inflate(new Uint8Array(plain), MAX_BYTES);
    return text === null ? null : loadStore(text);
  } catch {
    return null;
  }
}

export const hasData = (s: Store) => !!s.form.fullName.trim() || s.jobs.length > 0 || Object.keys(s.results).length > 0;

/** first wins everywhere; vacancies and generated texts that only second has are added, so two devices never lose them. A vacancy removed on either device stays removed. */
export function mergeStores(first: Store, second: Store): Store {
  const removedJobs = [...new Set([...first.removedJobs, ...second.removedJobs])];
  const ids = new Set(first.jobs.map((j) => j.id));
  return {
    ...first,
    results: { ...second.results, ...first.results },
    jobs: [...first.jobs, ...second.jobs.filter((j) => !ids.has(j.id))].filter((j) => !removedJobs.includes(j.id)),
    removedJobs,
  };
}
