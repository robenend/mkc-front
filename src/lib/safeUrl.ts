import { parseVideo } from './video';

/** Only allow http(s), mailto, tel and site-relative links in rendered content. */
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const u = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (u.startsWith('/') && !u.startsWith('//')) return u;
  return undefined;
}

export function isExternal(url: string) {
  return /^https?:\/\//i.test(url);
}

/** Embeddable player URL for a video link (YouTube, Vimeo, Facebook, Drive, Dailymotion, TikTok); null otherwise. */
export function videoEmbedUrl(url: string | null | undefined): string | null {
  const v = parseVideo(url);
  return v && v.provider !== 'file' ? v.src : null;
}
