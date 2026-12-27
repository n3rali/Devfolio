import type { Dict } from './i18n';
import type { DocLang, Lang } from './types';

type Sections = Dict['result']['sections'];

const EN: Sections = {
  about: 'Summary', skills: 'Skills', projects: 'Projects', experience: 'Experience', education: 'Education',
  contacts: 'Contacts', languages: 'Languages', certificates: 'Certificates', stack: 'Programming languages',
};

/** Section headings follow the document language, not the interface language. */
export const sectionsFor = (doc: DocLang, sections: Record<Lang, Sections>): Sections => (doc === 'en' ? EN : sections[doc]);
