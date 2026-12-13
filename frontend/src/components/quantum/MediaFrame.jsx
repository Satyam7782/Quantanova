import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../../services/apiClient';

const ASPECT_RATIOS = {
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '4/5': 'aspect-[4/5]',
  '3/4': 'aspect-[3/4]',
  '1/1': 'aspect-square',
};

/**
 * Clean editorial image treatment container with calibrated border, loading skeleton, and fallback state.
 */
export function MediaFrame({
  src,
  alt,
  caption,
  ratio = '16/9',
  fit = 'cover',
  loading = 'lazy',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  fetchPriority,
  placeholderLabel,
  className = '',
}) {
  const resolvedSrc = src ? resolveMediaUrl(src) : '';
  const [loadState, setLoadState] = useState({ src: resolvedSrc, loaded: false, errored: false });

  useEffect(() => {
    setLoadState({ src: resolvedSrc, loaded: false, errored: false });
  }, [resolvedSrc]);

  const showImage = Boolean(resolvedSrc) && !(loadState.src === resolvedSrc && loadState.errored);
  const isLoaded = loadState.src === resolvedSrc && loadState.loaded;

  const imageClassName =
    fit === 'contain'
      ? `max-h-full max-w-full w-auto h-auto object-contain object-center transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`
      : `h-full w-full object-cover transition-all duration-300 hover:scale-[1.02] ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`;

  const containerFitClass = fit === 'contain' ? 'flex items-center justify-center p-2' : '';

  return (
    <figure className={`overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] ${className}`}>
      <div
        aria-busy={showImage && !isLoaded ? 'true' : undefined}
        className={`relative w-full overflow-hidden bg-[#000000] ${containerFitClass} ${ASPECT_RATIOS[ratio] || 'aspect-video'}`}
      >
        {showImage ? (
          <>
            {!isLoaded && (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex flex-col items-center justify-center bg-[#0A0A0A] px-4 text-center"
              >
                <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#141414] via-[#0A0A0A] to-[#1A1508]" />
                <span className="relative text-[11px] font-mono uppercase tracking-widest text-[#D4AF37]/80">
                  Loading media...
                </span>
              </div>
            )}
            <img
              src={resolvedSrc}
              alt={alt}
              loading={loading}
              decoding="async"
              sizes={sizes}
              fetchpriority={fetchPriority}
              onLoad={() => setLoadState({ src: resolvedSrc, loaded: true, errored: false })}
              onError={() => setLoadState({ src: resolvedSrc, loaded: false, errored: true })}
              className={imageClassName}
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center scientific-grid-bg px-4 text-center">
            <span className="text-xs font-mono uppercase tracking-widest text-[#D4AF37]">
              {placeholderLabel || 'Media Frame'}
            </span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="border-t border-[#D4AF37]/25 px-4 py-2.5 text-xs text-[#B8B8B8]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
