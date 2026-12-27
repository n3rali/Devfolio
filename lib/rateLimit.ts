// shortcut: counts live in one server instance, so several instances allow more; move to a shared store or Vercel Firewall if abuse shows up
export function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    if (hits.size > 5000) hits.clear();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length < max) recent.push(now);
    else return false;
    hits.set(key, recent);
    return true;
  };
}

export const clientIp = (r: Request) => r.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
