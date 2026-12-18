import { notFound } from 'next/navigation';
import { loadSite } from '@/lib/site';
import { SiteRoot } from '@/components/site/site-root';
import { collectIconNames, loadIconData } from '@/lib/site-icons';

/**
 * Every public route is the same render with a different page key, so the
 * fetch-resolve-render sequence lives here once.
 *
 * `host` and `lang` arrive as route params (middleware puts them there) rather
 * than from `headers()`/`searchParams`. Reading either of those marks the route
 * dynamic, and a dynamic route is never stored in the route cache — which is
 * what made every visitor pay a full server render.
 *
 * The page is still fully server-rendered; it is just rendered once per
 * (tenant, language, path) and reused until it revalidates.
 */
export async function renderPage({
  page,
  host,
  lang,
}: {
  page: string;
  host: string;
  lang?: string;
}) {
  // `_` is middleware's placeholder for "this tenant's default language" — the
  // default is per-tenant and middleware can't look it up without a network call.
  const requested = lang && lang !== '_' ? lang : undefined;

  const bundle = await loadSite(decodeURIComponent(host), requested);

  // No tenant for this host, or the admin hasn't published yet. A 404 is the
  // honest answer — never fall back to some other company's content.
  if (!bundle) notFound();
  if (bundle.site.status !== 'published') notFound();

  // A language this site does not have is a 404, not a copy of the default
  // page cached under yet another key.
  if (requested && bundle.languages.length > 0 && !bundle.languages.some((l) => String(l.code).toLowerCase() === requested.toLowerCase())) notFound();

  const defaultLanguage = bundle.languages.find((l) => l.is_default)?.code || 'en';
  const active = bundle.translations?.language?.code || defaultLanguage;

  // The site's icons, fetched here so they are in the first paint (lib/site-icons.ts).
  const icons = await loadIconData(collectIconNames(bundle));

  return <SiteRoot bundle={bundle} initialPage={page} language={String(active)} icons={icons} />;
}

export type SiteRouteProps = {
  params: Promise<{ host: string; lang: string }>;
};

