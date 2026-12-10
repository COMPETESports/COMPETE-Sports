/**
 * An organizer's digital footprint, for their public page (041, Tom 10 Dec
 * 2026). Fields hold whatever was typed: a full URL, a bare domain or an
 * @handle. These turn that into a link and a short readable label.
 */

export type SocialKind = 'web' | 'facebook' | 'instagram' | 'tiktok';

/** Something openable, or null when there is nothing worth a link. */
export function socialHref(kind: SocialKind, raw: string | null | undefined): string | null {
  const t = (raw ?? '').trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  const handle = t.replace(/^@/, '').replace(/^\/+/, '');
  if (!handle) return null;
  if (/^(www\.)?(instagram|facebook|tiktok)\.com\//i.test(handle)) return `https://${handle}`;
  if (kind === 'instagram') return `https://www.instagram.com/${handle}`;
  if (kind === 'tiktok') return `https://www.tiktok.com/@${handle}`;
  if (kind === 'facebook') return `https://www.facebook.com/${handle}`;
  if (!t.includes('.')) return null;
  return `https://${t}`;
}

/** "ssova.com", "@ssovabeachvolleyball", "ssovabeachvolleyball". */
export function socialLabel(kind: SocialKind, href: string): string {
  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return href;
  }
  const path = u.pathname.replace(/\/+$/, '').replace(/^\/+/, '');
  if (kind === 'web') return (u.hostname.replace(/^www\./, '') + (path ? `/${path}` : '')).slice(0, 40);
  const first = path.split('/')[0] ?? '';
  if (!first) return u.hostname.replace(/^www\./, '');
  if (kind === 'tiktok') return first.startsWith('@') ? first : `@${first}`;
  if (kind === 'instagram') return `@${first}`;
  return first;
}

export interface FootprintLink {
  kind: SocialKind;
  name: string;
  href: string;
  label: string;
}

const NAMES: Record<SocialKind, string> = { web: 'Website', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' };

/** In Tom's order: website, Facebook, Instagram, TikTok. Blank ones drop out. */
export function footprint(links: Partial<Record<SocialKind, string | null>>): FootprintLink[] {
  return (['web', 'facebook', 'instagram', 'tiktok'] as SocialKind[]).flatMap((kind) => {
    const href = socialHref(kind, links[kind]);
    return href ? [{ kind, name: NAMES[kind], href, label: socialLabel(kind, href) }] : [];
  });
}
