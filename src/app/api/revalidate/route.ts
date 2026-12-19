import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Called by the backend right after an admin saves anything in the website
 * builder, so the change shows at once instead of after the cache window
 * (Vercel review 2026-12-19). Every site fetch carries the tag `site`
 * (lib/site.ts), so this refreshes all tenants' pages together; there are few.
 *
 * Needs REVALIDATE_SECRET here and the same value as
 * PUBLIC_SITE_REVALIDATE_SECRET in the backend's .env. Without it the route
 * refuses everything and pages simply refresh on their timer.
 */
export async function POST(request: NextRequest) {
  // Compared as bytes: timingSafeEqual throws when the byte lengths differ.
  const secret = Buffer.from(process.env.REVALIDATE_SECRET || '');
  const given = Buffer.from(request.headers.get('x-revalidate-secret') || '');
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(given, secret);
  if (!ok) return NextResponse.json({ ok: false }, { status: 401 });

  revalidateTag('site');
  return NextResponse.json({ ok: true, revalidated: 'site' });
}
