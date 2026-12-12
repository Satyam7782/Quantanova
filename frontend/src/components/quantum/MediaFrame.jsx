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
      ? 'max-h-full max-w-full w-auto h-auto object-contain object-center transition-opacity duration-300'
      : 'h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]';

  const containerFitClass = fit === 'contain' ? 'flex items-center justify-center p-2' : '';

  return (
    <figure className={`overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] ${className}`}>
      <div
        className={`relative w-full overflow-hidden bg-[#000000] ${containerFitClass} ${ASPECT_RATIOS[ratio] || 'aspect-video'}`}
      >
        {src ? (
          <img
            src={resolveMediaUrl(src)}
            alt={alt}
            loading="lazy"
            className={imageClassName}
          />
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
