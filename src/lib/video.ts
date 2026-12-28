/**
 * Turns a pasted video link into something the site can play.
 *
 * Supported: YouTube (watch, youtu.be, shorts, live, embed, playlists, start times), Vimeo (incl. unlisted),
 * Facebook videos and fb.watch, Google Drive files, Dailymotion, TikTok, and direct video files (.mp4, .webm, .ogg, .mov).
 * Anything else returns null and the page shows a "watch on …" link instead.
 */
export type VideoProvider = 'youtube' | 'vimeo' | 'facebook' | 'drive' | 'dailymotion' | 'tiktok' | 'file';

export interface VideoSource {
  provider: VideoProvider;
  /** iframe URL, or the file URL for provider "file". */
  src: string;
  /** Poster image when the provider offers one without an API key. */
  thumb: string | null;
  /** Portrait players (TikTok, YouTube Shorts). */
  vertical: boolean;
  /** Human name for "Watch on …" links. */
  label: string;
  /** The original link, for opening on the provider's site. */
  url: string;
}

const LABELS: Record<VideoProvider, string> = {
  youtube: 'YouTube', vimeo: 'Vimeo', facebook: 'Facebook', drive: 'Google Drive', dailymotion: 'Dailymotion', tiktok: 'TikTok', file: 'video file',
};

const YT_ID = /^[\w-]{11}$/;

/** "90", "1m30s", "1h2m3s" → seconds. */
function seconds(t: string | null): number {
  if (!t) return 0;
  if (/^\d+$/.test(t)) return Number(t);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

function make(provider: VideoProvider, src: string, url: string, thumb: string | null = null, vertical = false): VideoSource {
  return { provider, src, thumb, vertical, label: LABELS[provider], url };
}

export function parseVideo(raw: string | null | undefined): VideoSource | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const url = u.toString();
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const parts = u.pathname.split('/').filter(Boolean);

  // ── YouTube ──
  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'youtu.be') {
    let id: string | null = null;
    let vertical = false;
    if (host === 'youtu.be') id = parts[0] ?? null;
    else if (parts[0] === 'watch') id = u.searchParams.get('v');
    else if (['embed', 'live', 'shorts', 'v', 'e'].includes(parts[0])) {
      id = parts[1] ?? null;
      vertical = parts[0] === 'shorts';
    }
    const list = u.searchParams.get('list');
    const start = seconds(u.searchParams.get('t') ?? u.searchParams.get('start'));
    const q = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1' });
    if (start) q.set('start', String(start));
    if (id && YT_ID.test(id)) {
      if (list && /^[\w-]+$/.test(list)) q.set('list', list);
      return make('youtube', `https://www.youtube-nocookie.com/embed/${id}?${q}`, url, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, vertical);
    }
    if (list && /^[\w-]+$/.test(list)) {
      q.set('list', list);
      return make('youtube', `https://www.youtube-nocookie.com/embed/videoseries?${q}`, url);
    }
    return null;
  }

  // ── Vimeo ── vimeo.com/123, vimeo.com/123/abcdef (unlisted), vimeo.com/channels/x/123, player.vimeo.com/video/123
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const at = parts.findIndex((p) => /^\d+$/.test(p));
    if (at < 0) return null;
    const id = parts[at];
    const hash = u.searchParams.get('h') ?? (parts[at + 1] && /^[\da-f]{6,}$/i.test(parts[at + 1]) ? parts[at + 1] : null);
    const q = new URLSearchParams({ dnt: '1' });
    if (hash) q.set('h', hash);
    return make('vimeo', `https://player.vimeo.com/video/${id}?${q}`, url, `https://vumbnail.com/${id}.jpg`);
  }

  // ── Facebook ── any video, reel or watch link, and fb.watch short links
  if (host === 'facebook.com' || host === 'fb.watch' || host === 'web.facebook.com') {
    const isVideo = host === 'fb.watch' || /\/(videos|reel|watch)\b/.test(u.pathname) || u.searchParams.has('v');
    if (!isVideo) return null;
    const vertical = parts[0] === 'reel';
    return make('facebook', `https://www.facebook.com/plugins/video.php?${new URLSearchParams({ href: url, show_text: 'false' })}`, url, null, vertical);
  }

  // ── Google Drive ── drive.google.com/file/d/ID/view or open?id=ID
  if (host === 'drive.google.com') {
    const id = parts[0] === 'file' && parts[1] === 'd' ? parts[2] : u.searchParams.get('id');
    return id && /^[\w-]{10,}$/.test(id) ? make('drive', `https://drive.google.com/file/d/${id}/preview`, url) : null;
  }

  // ── Dailymotion ──
  if (host === 'dailymotion.com' || host === 'dai.ly') {
    const id = host === 'dai.ly' ? parts[0] : parts[0] === 'video' ? parts[1] : parts[0] === 'embed' ? parts[2] : null;
    const clean = id?.split('_')[0];
    return clean && /^[a-z0-9]+$/i.test(clean)
      ? make('dailymotion', `https://www.dailymotion.com/embed/video/${clean}`, url, `https://www.dailymotion.com/thumbnail/video/${clean}`)
      : null;
  }

  // ── TikTok ── tiktok.com/@user/video/ID
  if (host === 'tiktok.com') {
    const at = parts.indexOf('video');
    const id = at >= 0 ? parts[at + 1] : null;
    return id && /^\d+$/.test(id) ? make('tiktok', `https://www.tiktok.com/embed/v2/${id}`, url, null, true) : null;
  }

  // ── Direct files (uploads, CDN links) ──
  if (/\.(mp4|webm|ogv|ogg|mov|m4v)$/i.test(u.pathname)) return make('file', url, url);

  return null;
}

/** Thumbnail for a link, if the provider has a public one. */
export const videoThumb = (url?: string | null) => parseVideo(url)?.thumb ?? null;

/** Host name for "Watch on …" when a link cannot be embedded, e.g. "example.org". */
export function linkHost(url?: string | null) {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
}
