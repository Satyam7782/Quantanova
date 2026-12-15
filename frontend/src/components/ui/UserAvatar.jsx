import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../../services/apiClient';

export function getUserInitials(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'QN';
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'QN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-20 w-20 text-xl',
};

export function UserAvatar({ fullName, avatarUrl, size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const resolvedUrl = avatarUrl ? resolveMediaUrl(avatarUrl) : '';
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const initials = getUserInitials(fullName);

  if (resolvedUrl && !imgError) {
    return (
      <img
        src={resolvedUrl}
        alt={fullName ? `${fullName} profile photo` : 'User profile photo'}
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-[#D4AF37]/45 object-cover bg-[#141414] ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={fullName ? `${fullName} initials` : 'User avatar'}
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#141414] font-semibold tracking-wide text-[#F5B041] select-none ${className}`}
    >
      {initials}
    </span>
  );
}
