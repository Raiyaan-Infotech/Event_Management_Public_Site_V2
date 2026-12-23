import type { Metadata } from 'next';
import { renderPage } from '@/app/_render';
import { loadSite } from '@/lib/site';
import { buildLegalPages, findPageForViewKey, viewKeyFromHref } from '@/components/site/sections/preview-shared';

// Must be a literal; see the sibling routes.
export const revalidate = 60;

// A dynamic-segment route with no generateStaticParams is treated as fully
// dynamic and never enters the route cache — which is exactly the problem this
// restructure exists to fix. Returning an empty list prebuilds nothing while
// opting the route into on-demand ISR: each (tenant, language, path) renders
// once and is then served from cache until it revalidates.
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

/** The custom page's own title (Terms, Privacy, …) as the tab title. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ host: string; lang: string; slug: string }>;
}): Promise<Metadata> {
  const { host, lang, slug } = await params;
  const bundle = await loadSite(decodeURIComponent(host), lang !== '_' ? lang : undefined);
  if (!bundle) return {};
  const page = findPageForViewKey(viewKeyFromHref(slug), buildLegalPages(bundle.pages || []));
  return page?.title ? { title: page.title } : {};
}

/**
 * Custom pages the admin creates in the builder, plus Terms / Privacy. The
 * renderer resolves an unknown key against that list and 404s if it matches
 * nothing, so this route needs no extra work.
 */
export default async function CustomPage({
  params,
}: {
  params: Promise<{ host: string; lang: string; slug: string }>;
}) {
  const { host, lang, slug } = await params;
  return renderPage({ page: slug, host, lang });
}
