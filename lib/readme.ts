import { isLogin } from './github';

const MAX = 1500;
const isRepoName = (n: string) => /^[\w.-]{1,100}$/.test(n) && !/^\.+$/.test(n);

/** Plain prose from Markdown: badges, images, HTML and code blocks say nothing about the project. */
export function cleanReadme(md: string): string {
  return md
    .slice(0, 20_000)
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX);
}

// raw.githubusercontent.com does not count against the GitHub API rate limit
async function rawReadme(login: string, repo: string, method: 'GET' | 'HEAD'): Promise<Response | null> {
  for (const file of ['README.md', 'readme.md']) {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${login}/${repo}/HEAD/${file}`, { method, signal: AbortSignal.timeout(4000) });
      if (res.ok) return res;
    } catch {
      return null;
    }
  }
  return null;
}

/** README text per repo; anything missing, slow or unsafe is left out. */
export async function fetchReadmes(login: string, repos: string[]): Promise<Record<string, string>> {
  if (!isLogin(login)) return {};
  const entries = await Promise.all(repos.filter(isRepoName).slice(0, 6).map(async (name) => {
    try {
      const res = await rawReadme(login, name, 'GET');
      return [name, res ? cleanReadme(await res.text()) : ''] as const;
    } catch {
      return [name, ''] as const;
    }
  }));
  return Object.fromEntries(entries.filter(([, text]) => text));
}

export const hasReadme = async (login: string, repo: string) => isRepoName(repo) && (await rawReadme(login, repo, 'HEAD')) !== null;
