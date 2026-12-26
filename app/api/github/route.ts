import { mapGithub, parseGithubInput, type GhRepo, type GhUser } from '@/lib/github';

const err = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(request: Request) {
  const login = parseGithubInput(new URL(request.url).searchParams.get('user') ?? '');
  if (!login) return err('invalid', 400);

  const headers: HeadersInit = { Accept: 'application/vnd.github+json', 'User-Agent': 'devfolio' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${login}`, { headers }),
      fetch(`https://api.github.com/users/${login}/repos?per_page=100&sort=updated`, { headers }),
    ]);
    for (const res of [userRes, reposRes]) {
      if (res.status === 404) return err('notFound', 404);
      if ((res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0') return err('rateLimit', 429);
      if (!res.ok) return err('upstream', 502);
    }
    return Response.json(mapGithub((await userRes.json()) as GhUser, (await reposRes.json()) as GhRepo[]));
  } catch {
    return err('upstream', 502);
  }
}
