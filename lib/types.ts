export type Lang = 'kk' | 'ru';
/** Language of the generated document; the interface itself stays kk/ru. */
export const DOC_LANGS = ['kk', 'ru', 'en'] as const;
export type DocLang = (typeof DOC_LANGS)[number];
/** Optional fields are missing in profiles saved before the GitHub check existed. */
export type Repo = {
  name: string; description: string | null; language: string | null; stars: number; url: string;
  homepage?: string; topics?: string[]; pushedAt?: string; hasReadme?: boolean;
};
export type Profile = { login: string; name: string; avatarUrl: string; bio: string; location: string; blog: string; repos: Repo[] };
export type Education = { school: string; degree: string; years: string };
export type Experience = { company: string; role: string; period: string; description: string };
export type LanguageSkill = { name: string; level: string };
export type Certificate = { name: string; issuer: string; year: string };
export type FormData = {
  fullName: string; title: string; location: string; email: string; phone: string; link: string;
  skills: string[]; education: Education[]; experience: Experience[]; languages: LanguageSkill[]; certificates: Certificate[];
  selectedRepos: string[];
};
export type Translatable = Pick<FormData, 'fullName' | 'title' | 'location' | 'education' | 'experience' | 'languages' | 'certificates'>;
/** localized = the user's own form texts in the document language; src detects a form edited since. */
export type AiResult = {
  summary: string; skills: string[]; projects: { name: string; description: string }[];
  localized?: { src: string; form: Translatable };
};
export type MatchResult = { title: string; score: number; matched: string[]; missing: string[]; tips: string[]; coverLetter: string };
export type Question = { question: string; hint: string };
export const JOB_STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export type Job = {
  id: string; text: string; status: JobStatus; createdAt: string;
  match: Partial<Record<DocLang, MatchResult>>; questions: Partial<Record<DocLang, Question[]>>; tailored: Partial<Record<DocLang, AiResult>>;
};
export type Store = {
  version: 1; profile: Profile | null; form: FormData; results: Partial<Record<DocLang, AiResult>>; jobs: Job[]; jobDraft: string;
  /** Ids of removed vacancies, so merging with another device does not bring them back. */
  removedJobs: string[];
  template: 'minimal' | 'cards'; resumeTemplate: 'modern' | 'harvard';
};
