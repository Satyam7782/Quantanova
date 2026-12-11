import { resolveMediaUrl } from '../../services/apiClient';

const ASPECT_RATIOS = {
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '4/5': 'aspect-[4/5]',
  '3/4': 'aspect-[3/4]',
  '1/1': 'aspect-square',
};

/**
 * Clean editorial image treatment container with calibrated border and optional caption.
 */
export function MediaFrame({
  src,
  alt,
  caption,
  ratio = '16/9',
  fit = 'cover',
  placeholderLabel,
  className = '',
}) {
  const imageClassName =
    fit === 'contain'
      ? 'h-full w-full object-contain object-center transition-opacity duration-300'
      : 'h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]';

  return (
    <figure className={`overflow-hidden rounded-xl border border-[#252525] bg-[#161616] ${className}`}>
      <div className={`relative w-full overflow-hidden bg-[#101010] ${ASPECT_RATIOS[ratio] || 'aspect-video'}`}>
        {src ? (
          <img
            src={resolveMediaUrl(src)}
            alt={alt}
            loading="lazy"
            className={imageClassName}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center scientific-grid-bg px-4 text-center">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B89A5A]">
              {placeholderLabel || 'Media Frame'}
            </span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="border-t border-[#252525] px-4 py-2.5 text-xs text-[#A3A3A3]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
