import type { AiResult, FormData, Translatable } from './types';

const translatable = ({ fullName, title, location, education, experience, languages, certificates }: FormData): Translatable =>
  ({ fullName, title, location, education, experience, languages, certificates });

export const sourceKey = (form: FormData) => JSON.stringify(translatable(form));

/** Form texts in the document language; the typed ones if there is no translation or the form was edited after it. */
export const localizedForm = (form: FormData, ai: AiResult): FormData =>
  ai.localized?.src === sourceKey(form) ? { ...form, ...ai.localized.form } : form;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Accepts the model's translation only where the user typed something, so it cannot add facts. */
export function parseLocalized(x: unknown, form: FormData): AiResult['localized'] {
  if (!isObj(x)) return undefined;
  const text = (src: string, out: unknown) => (src.trim() && typeof out === 'string' && out.trim() ? out.trim() : src);
  const rows = <T extends Record<string, string>>(src: T[], out: unknown): T[] | null =>
    Array.isArray(out) && out.length === src.length
      ? src.map((row, i) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, text(v, isObj(out[i]) ? out[i][k] : undefined)])) as T)
      : src.length === 0 ? [] : null;
  const education = rows(form.education, x.education);
  const experience = rows(form.experience, x.experience);
  const languages = rows(form.languages, x.languages);
  const certificates = rows(form.certificates, x.certificates);
  if (!education || !experience || !languages || !certificates) return undefined;
  return {
    src: sourceKey(form),
    form: { fullName: text(form.fullName, x.fullName), title: text(form.title, x.title), location: text(form.location, x.location), education, experience, languages, certificates },
  };
}
