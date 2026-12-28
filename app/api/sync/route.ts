import { BlobPreconditionFailedError, del, get, put } from '@vercel/blob';
import { clientIp, rateLimit } from '@/lib/rateLimit';

// Stores encrypted profiles by an id derived from the visitor's recovery code. The server can read neither the code nor the data.
const allow = rateLimit(120, 10 * 60_000);
const MAX_CHARS = 700_000;

const json = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const err = (error: string, status: number) => json({ error }, status);
const isId = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{32}$/.test(x);
const path = (id: string) => `profiles/${id}`;

async function guarded(request: Request, run: () => Promise<Response>): Promise<Response> {
  if (!allow(clientIp(request))) return err('limit', 429);
  try {
    return await run();
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError) return err('conflict', 409);
    console.error('sync', e);
    return err('storage', 502);
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get('id');
  if (!isId(id)) return err('invalid', 400);
  return guarded(request, async () => {
    const r = await get(path(id), { access: 'private', useCache: false, ifNoneMatch: params.get('etag') || undefined });
    if (!r) return err('notFound', 404);
    if (r.statusCode === 304) return json({ etag: r.blob.etag, unchanged: true });
    return json({ etag: r.blob.etag, data: await new Response(r.stream).text() });
  });
}

export async function PUT(request: Request) {
  const text = await request.text();
  if (text.length > MAX_CHARS + 200) return err('invalid', 400);
  let body: { id?: unknown; data?: unknown; etag?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return err('invalid', 400);
  }
  const { id, data, etag } = body;
  if (!isId(id) || typeof data !== 'string' || !/^[\w-]{20,}$/.test(data) || (etag !== undefined && typeof etag !== 'string')) return err('invalid', 400);
  return guarded(request, async () => {
    const blob = await put(path(id), data, {
      access: 'private', addRandomSuffix: false, contentType: 'text/plain',
      // a write based on an older version is refused, so the browser merges first instead of erasing another device's changes
      ...(etag ? { ifMatch: etag } : { allowOverwrite: true }),
    });
    return json({ etag: blob.etag });
  });
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!isId(id)) return err('invalid', 400);
  return guarded(request, async () => {
    await del(path(id));
    return new Response(null, { status: 204 });
  });
}
