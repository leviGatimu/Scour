'use client';
/* eslint-disable @next/next/no-img-element -- pre-sized local WebP variants; srcSet below covers both widths. */
import { useState } from 'react';
import type { Photo as PhotoData } from '@/lib/imagery';

/**
 * Illustrative photo in a fixed-ratio box. The box keeps its size before load (no layout shift) and shows a
 * brand gradient if the file cannot load. `label` adds the visible "Illustrative" tag required for demo use.
 */
export function Photo({
  photo,
  ratio = 'aspect-[3/2]',
  sizes = '(min-width: 1024px) 400px, 100vw',
  priority = false,
  label = true,
  className = '',
  decorative = false,
  fill = false,
}: {
  photo: PhotoData;
  /** Box ratio class; ignored with `fill`. */
  ratio?: string;
  /** Cover the nearest positioned ancestor instead of sizing by ratio. */
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  label?: boolean | string;
  className?: string;
  /** When nearby text already names the subject, hide the image from assistive technology. */
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={`overflow-hidden bg-[linear-gradient(135deg,#9bcfc4,#087f75_60%,#075e59)] ${fill ? 'absolute inset-0' : `relative ${ratio}`} ${className}`}
    >
      {!failed && (
        <img
          src={`${photo.base}-800.webp`}
          srcSet={`${photo.base}-800.webp 800w, ${photo.base}-1600.webp 1600w`}
          sizes={sizes}
          alt={decorative ? '' : photo.alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {label && (
        <span className="absolute bottom-2 left-2 rounded-[6px] bg-ink/70 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
          {typeof label === 'string' ? label : 'Illustrative'}
        </span>
      )}
    </div>
  );
}
