import { useState } from 'react';
import { parseVideo } from '../lib/video';
import { Placeholder, PlayIcon } from './modern';
import { useT } from '../lib/i18n';

const AUTOPLAY: Partial<Record<string, [string, string]>> = {
  youtube: ['autoplay', '1'], vimeo: ['autoplay', '1'], dailymotion: ['autoplay', '1'], facebook: ['autoplay', 'true'],
};

/**
 * Plays a pasted video link on the page. Shows a poster with a play button first and loads the
 * provider's player only when pressed, so pages stay fast and nothing is sent to the provider until then.
 */
export function VideoPlayer({ url, title, poster, className = '', onPlay }: { url?: string | null; title: string; poster?: string | null; className?: string; onPlay?: () => void }) {
  const { t: tr } = useT();
  const [playing, setPlaying] = useState(false);
  const v = parseVideo(url);
  if (!v) return null;
  const image = poster || v.thumb;
  const frame = `relative isolate aspect-video w-full overflow-hidden bg-ink-950 ${className}`;

  if (v.provider === 'file') {
    return (
      <div className={frame}>
        <video onPlay={onPlay} controls preload="metadata" playsInline poster={image ?? undefined} className="absolute inset-0 h-full w-full bg-black object-contain" src={v.src}>
          <a href={v.src}>{tr('Download the video')}</a>
        </video>
      </div>
    );
  }

  if (playing) {
    const src = new URL(v.src);
    const auto = AUTOPLAY[v.provider];
    if (auto) src.searchParams.set(auto[0], auto[1]);
    return (
      <div className={frame}>
        <iframe
          src={src.toString()}
          title={tr('Video: {title}', { title })}
          className={v.vertical ? 'absolute inset-y-0 left-1/2 h-full aspect-[9/16] -translate-x-1/2 bg-black' : 'absolute inset-0 h-full w-full'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          // YouTube refuses to play (error 153) when no referrer is sent.
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <button type="button" onClick={() => { setPlaying(true); onPlay?.(); }} className={`group ${frame} block text-left`} aria-label={tr('Play video: {title}', { title })}>
      {image ? (
        <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
      ) : (
        <Placeholder letter={title} big />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-ink-950/20 to-ink-950/10" aria-hidden />
      <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
        <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white text-brand-700 shadow-2xl transition duration-300 group-hover:scale-110 sm:h-24 sm:w-24">
          <span className="ping-soft absolute inset-0 rounded-full bg-white/60" />
          <PlayIcon className="relative ml-1 h-8 w-8 sm:h-9 sm:w-9" />
        </span>
      </span>
      <span className="absolute bottom-4 left-4 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md sm:bottom-6 sm:left-6">
        {tr('Plays from {site}', { site: v.label })}
      </span>
    </button>
  );
}
