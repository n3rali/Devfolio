export type Lang = 'kk' | 'ru';
export type Repo = { name: string; description: string | null; language: string | null; stars: number; url: string };
export type Profile = { login: string; name: string; avatarUrl: string; bio: string; location: string; blog: string; repos: Repo[] };
export type Education = { school: string; degree: string; years: string };
export type Experience = { company: string; role: string; period: string; description: string };
export type FormData = {
  fullName: string; title: string; location: string; email: string; phone: string; link: string;
  skills: string[]; education: Education[]; experience: Experience[]; selectedRepos: string[];
};
export type AiResult = { summary: string; skills: string[]; projects: { name: string; description: string }[] };
export type MatchResult = { score: number; matched: string[]; missing: string[]; tips: string[]; coverLetter: string };
export type Store = { version: 1; profile: Profile | null; form: FormData; results: Partial<Record<Lang, AiResult>>; template: 'minimal' | 'cards'; resumeTemplate: 'modern' | 'harvard' };
