'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';

/** Loads the Vimeo player only after a click, so nothing plays or tracks on page load. */
export default function Film({ vimeoId, title, place, poster }: { vimeoId: string; title: string; place: string; poster: { src: string; alt: string } }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="m-0">
      <div className="relative aspect-video overflow-hidden rounded-md bg-[#1c1a14]">
        {on ? (
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0&dnt=1`}
            title={`${title}, a film by Kevin Craig`}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button type="button" onClick={() => setOn(true)} aria-label={`Play the film: ${title}`} className="group absolute inset-0 h-full w-full">
            <img src={poster.src} alt={poster.alt} loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/10" />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#f3eee6] text-[#22201a]">
              <Play className="ml-1 h-6 w-6 fill-current" />
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="kc-serif text-[26px] leading-tight">{title}</span>
        <span className="text-[15px] opacity-75">{place}</span>
      </figcaption>
    </figure>
  );
}
