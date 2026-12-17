/**
 * Shared URI / href sanitization helpers preventing dangerous schemes
 * (javascript:, data:, vbscript:, file:, protocol-relative //) from rendering in UI links or media tags.
 */

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

/**
 * Returns true if the input contains ASCII control characters.
 */
export function hasControlCharacters(value) {
  return typeof value === 'string' && CONTROL_CHAR_REGEX.test(value);
}

/**
 * Validates that a candidate string is a safe single-slash application-relative path.
 */
export function isSafeAppRelativePath(value) {
  if (!value || typeof value !== 'string') return false;
  if (CONTROL_CHAR_REGEX.test(value)) return false;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return false;
  }
  const pathOnly = trimmed.split(/[?#]/, 1)[0];
  if (pathOnly.includes(':')) return false;
  return !pathOnly.split('/').includes('..');
}

/**
 * Sanitizes an arbitrary URL for use in an <a href> or navigation target.
 * Allows http:, https:, safe /api/ paths, and optionally app-relative / paths.
 * Returns empty string for unsafe or malformed values.
 */
export function sanitizeSafeHref(rawUrl, { allowRelative = false } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  if (CONTROL_CHAR_REGEX.test(rawUrl)) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.includes('\\') || trimmed.startsWith('//')) return '';

  if (trimmed.startsWith('/')) {
    if (!isSafeAppRelativePath(trimmed)) return '';
    if (allowRelative || trimmed.startsWith('/api/')) {
      return trimmed;
    }
    return '';
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
      || !parsed.hostname
      || parsed.username
      || parsed.password
    ) {
      return '';
    }
    return trimmed;
  } catch {
    return '';
  }
}

/**
 * Returns true when the sanitized URL points to an external HTTP(S) target or /api/ endpoint.
 */
export function isExternalOrApiUrl(rawUrl) {
  const safe = sanitizeSafeHref(rawUrl);
  return Boolean(safe && /^(https?:\/\/|\/api\/)/i.test(safe));
}
