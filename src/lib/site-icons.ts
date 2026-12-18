import type { IconifyJSON } from '@iconify/react';

/**
 * Icon data for a site, fetched on the SERVER (2026-12-18, performance).
 *
 * Feature / how-it-works / social icons are Iconify names the admin picked
 * ("lucide:heart", "simple-icons:instagram"). `<Icon>` used to fetch each set
 * from api.iconify.design in the visitor's browser after the page loaded, so
 * icons appeared late — empty squares first, then a pop-in. Now the page render
 * fetches the icons this site uses (cached a day by Next's fetch cache, like
 * the page itself), and SiteRoot registers them before the first paint.
 *
 * If Iconify is slow or down, this returns what it has and the browser falls
 * back to fetching as before — it never blocks or fails the page.
 */

const ICON_FIELDS = new Set(['icon', 'icon_key', 'icon_name', 'iconName', 'iconKey']);
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_ICONS = 300;
const TIMEOUT_MS = 2500;

// Used by the sections when a row has no icon of its own.
const DEFAULT_ICONS = ['lucide:circle-check-big', 'simple-icons:linktree'];

/** Every icon name the bundle can show, in the forms the sections build them. */
export function collectIconNames(bundle: unknown): string[] {
  const names = new Set<string>(DEFAULT_ICONS);
  const seen = new WeakSet<object>();
  const add = (raw: string) => {
    const value = raw.trim();
    if (!value || value.length > 80) return;
    for (const v of new Set([value, value.toLowerCase()])) {
      if (v.includes(':')) {
        if (NAME_RE.test(v)) names.add(v);
      } else if (/^[a-z0-9-]+$/.test(v)) {
        // Bare names: features / how-it-works read them as lucide, social links as simple-icons.
        names.add(`lucide:${v}`);
        names.add(`simple-icons:${v}`);
      }
    }
  };
  const walk = (node: unknown, depth: number) => {
    if (!node || typeof node !== 'object' || depth > 12 || names.size > MAX_ICONS) return;
    if (seen.has(node as object)) return;
    seen.add(node as object);
    if (Array.isArray(node)) {
      for (const item of node) walk(item, depth + 1);
      return;
    }
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (ICON_FIELDS.has(key) && typeof value === 'string') add(value);
      else if (key === 'social_network' && typeof value === 'string') add(value);
      else if (value && typeof value === 'object') walk(value, depth + 1);
    }
  };
  walk(bundle, 0);
  return [...names].slice(0, MAX_ICONS);
}

async function fetchSet(prefix: string, icons: string[]): Promise<IconifyJSON | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `https://api.iconify.design/${encodeURIComponent(prefix)}.json?icons=${icons.map(encodeURIComponent).join(',')}`;
    const res = await fetch(url, { signal: controller.signal, next: { revalidate: 86400 } });
    if (!res.ok) return null;
    const data = (await res.json()) as IconifyJSON | number;
    return data && typeof data === 'object' && data.icons ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The icon sets for these names, one request per prefix, all at once. */
export async function loadIconData(names: string[]): Promise<IconifyJSON[]> {
  const byPrefix = new Map<string, string[]>();
  for (const name of names) {
    const [prefix, icon] = name.split(':');
    if (!prefix || !icon) continue;
    byPrefix.set(prefix, [...(byPrefix.get(prefix) || []), icon]);
  }
  const sets = await Promise.all([...byPrefix].map(([prefix, icons]) => fetchSet(prefix, icons)));
  // Names that do not exist come back as `not_found`; keep only real icon data.
  return sets
    .filter((s): s is IconifyJSON => !!s)
    .map(({ prefix, icons, aliases, width, height }) => ({ prefix, icons, aliases, width, height }));
}
