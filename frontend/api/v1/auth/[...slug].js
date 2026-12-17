/**
 * Vercel Serverless same-origin authentication proxy for QuantaNova.
 *
 * Strictly forwards only allowlisted `/api/v1/auth/*` endpoints to a validated
 * Render backend origin so `qn_refresh_token` (HttpOnly) and `XSRF-TOKEN` are
 * scoped as first-party cookies on the Vercel origin without exposing secrets
 * or opening an SSRF / open-proxy path.
 */

export const ALLOWED_AUTH_ENDPOINTS = new Map([
  ['csrf', 'GET'],
  ['me', 'GET'],
  ['login', 'POST'],
  ['register', 'POST'],
  ['refresh', 'POST'],
  ['logout', 'POST'],
  ['change-password', 'POST'],
  ['recovery-request', 'POST'],
  ['reset-password', 'POST'],
]);

export const PRODUCTION_ORIGIN = 'https://quantanova-api.onrender.com';
export const STAGING_ORIGIN = 'https://quantanova-api-staging.onrender.com';

export const ALLOWED_AUTH_PROXY_ORIGINS = new Set([
  PRODUCTION_ORIGIN,
  STAGING_ORIGIN,
]);

const ALLOWED_VERCEL_ENVS = new Set(['production', 'preview', 'development']);

const ALLOWED_FORWARD_HEADERS = [
  'cookie',
  'authorization',
  'x-xsrf-token',
  'origin',
  'content-type',
  'accept',
  'accept-language',
  'user-agent',
];

const MAX_BODY_BYTES = 64 * 1024;
const DEFAULT_UPSTREAM_TIMEOUT_MS = 25000;

/**
 * Validates and resolves the upstream backend origin for the auth proxy.
 * Fails closed if `AUTH_PROXY_TARGET` is missing, malformed, untrusted, or
 * mismatched with the active Vercel environment / Git branch.
 */
export function resolveUpstreamOrigin(env = process.env) {
  const configured = typeof env?.AUTH_PROXY_TARGET === 'string'
    ? env.AUTH_PROXY_TARGET.trim()
    : '';
  if (!configured) {
    throw new Error('AUTH_PROXY_TARGET is required.');
  }

  let parsed;
  try {
    parsed = new URL(configured);
  } catch {
    throw new Error('Invalid AUTH_PROXY_TARGET URL.');
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    (parsed.pathname !== '/' && parsed.pathname !== '') ||
    parsed.search ||
    parsed.hash ||
    !ALLOWED_AUTH_PROXY_ORIGINS.has(parsed.origin)
  ) {
    throw new Error('AUTH_PROXY_TARGET must exactly match an allowlisted QuantaNova HTTPS origin.');
  }

  const vercelEnv = typeof env?.VERCEL_ENV === 'string' ? env.VERCEL_ENV.trim().toLowerCase() : '';
  const gitBranch = typeof env?.VERCEL_GIT_COMMIT_REF === 'string' ? env.VERCEL_GIT_COMMIT_REF.trim() : '';

  if (env?.VERCEL === '1' && !vercelEnv) {
    throw new Error('VERCEL_ENV must be present when running on Vercel.');
  }

  if (vercelEnv && !ALLOWED_VERCEL_ENVS.has(vercelEnv)) {
    throw new Error('Unrecognized VERCEL_ENV value.');
  }

  if (vercelEnv === 'production') {
    if (gitBranch && gitBranch !== 'main') {
      throw new Error('Environment mismatch: production target on non-main branch.');
    }
    if (parsed.origin !== PRODUCTION_ORIGIN) {
      throw new Error('Production environment cannot target Staging backend.');
    }
  } else if (vercelEnv === 'preview' || vercelEnv === 'development') {
    if (gitBranch === 'main' && vercelEnv === 'preview') {
      throw new Error('Environment mismatch: preview target on main branch.');
    }
    if (parsed.origin !== STAGING_ORIGIN) {
      throw new Error('Preview or development environment cannot target Production backend.');
    }
  }

  if (gitBranch && gitBranch !== 'main' && parsed.origin === PRODUCTION_ORIGIN) {
    throw new Error('Non-main branch cannot target Production backend.');
  }

  if (gitBranch === 'main' && parsed.origin === STAGING_ORIGIN) {
    throw new Error('Main branch cannot target Staging backend.');
  }

  return parsed.origin;
}

/**
 * Extracts and strictly validates a single allowlisted auth endpoint slug.
 * Rejects path traversal, encoded separators, multi-segment paths, and
 * non-auth routes.
 */
export function resolveAuthEndpoint(req) {
  const rawUrl = typeof req?.url === 'string' ? req.url : '';
  if (rawUrl) {
    const pathnameOnly = rawUrl.split('#')[0].split('?')[0];
    if (
      pathnameOnly.includes('\\') ||
      /%2f|%5c|%2e/i.test(pathnameOnly) ||
      pathnameOnly.includes('..')
    ) {
      return null;
    }

    const match = pathnameOnly.match(/^\/api\/v1\/auth\/([^/]+)$/);
    if (match) {
      const segment = match[1];
      return ALLOWED_AUTH_ENDPOINTS.has(segment) ? segment : null;
    }

    // If URL does not start cleanly with `/api/v1/auth/<single-segment>`,
    // still check if Vercel passed relative query slug without full prefix.
    if (pathnameOnly.startsWith('/api/')) {
      return null;
    }
  }

  const querySlug = req?.query?.slug;
  let segment = null;
  if (Array.isArray(querySlug)) {
    if (querySlug.length !== 1) {
      return null;
    }
    segment = querySlug[0];
  } else if (typeof querySlug === 'string') {
    segment = querySlug;
  }

  if (
    typeof segment !== 'string' ||
    segment.includes('/') ||
    segment.includes('\\') ||
    segment.includes('..') ||
    /%2f|%5c|%2e/i.test(segment)
  ) {
    return null;
  }

  return ALLOWED_AUTH_ENDPOINTS.has(segment) ? segment : null;
}

function readHeaderCaseInsensitive(headers, name) {
  if (!headers) {
    return undefined;
  }
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target && value !== undefined && value !== null) {
      return Array.isArray(value) ? value.join(', ') : String(value);
    }
  }
  return undefined;
}

export function buildUpstreamHeaders(reqHeaders) {
  const out = {};
  for (const name of ALLOWED_FORWARD_HEADERS) {
    const value = readHeaderCaseInsensitive(reqHeaders, name);
    if (value !== undefined && value !== '') {
      out[name] = value;
    }
  }
  return out;
}

export async function readRequestBody(req) {
  if (req?.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > MAX_BODY_BYTES) {
        const err = new Error('Payload too large.');
        err.statusCode = 413;
        throw err;
      }
      return req.body.byteLength > 0 ? req.body : undefined;
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        const err = new Error('Payload too large.');
        err.statusCode = 413;
        throw err;
      }
      return req.body.length > 0 ? req.body : undefined;
    }
    const serialized = JSON.stringify(req.body);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
      const err = new Error('Payload too large.');
      err.statusCode = 413;
      throw err;
    }
    return serialized;
  }

  if (!req || typeof req[Symbol.asyncIterator] !== 'function') {
    return undefined;
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      const err = new Error('Payload too large.');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }

  if (chunks.length === 0) {
    return undefined;
  }
  return Buffer.concat(chunks);
}

export function extractSetCookies(headers) {
  if (!headers) {
    return [];
  }
  if (typeof headers.getSetCookie === 'function') {
    return headers.getSetCookie().filter(Boolean);
  }
  if (typeof headers.raw === 'function') {
    const raw = headers.raw();
    if (Array.isArray(raw?.['set-cookie'])) {
      return raw['set-cookie'].filter(Boolean);
    }
  }
  const single = typeof headers.get === 'function' ? headers.get('set-cookie') : null;
  return single ? [single] : [];
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Vary', 'Origin, Cookie');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  const endpoint = resolveAuthEndpoint(req);
  if (!endpoint) {
    return sendJson(res, 404, {
      success: false,
      code: 'NOT_FOUND',
      message: 'Authentication endpoint not found.',
    });
  }

  const expectedMethod = ALLOWED_AUTH_ENDPOINTS.get(endpoint);
  const actualMethod = String(req?.method || '').toUpperCase();
  if (actualMethod !== expectedMethod) {
    return sendJson(
      res,
      405,
      {
        success: false,
        code: 'METHOD_NOT_ALLOWED',
        message: 'HTTP method not allowed for this authentication endpoint.',
      },
      { Allow: expectedMethod },
    );
  }

  let upstreamOrigin;
  try {
    upstreamOrigin = resolveUpstreamOrigin(process.env);
  } catch {
    return sendJson(res, 500, {
      success: false,
      code: 'AUTH_PROXY_MISCONFIGURED',
      message: 'Authentication proxy target is not properly configured.',
    });
  }

  const upstreamHeaders = buildUpstreamHeaders(req.headers);
  let requestBody;
  if (actualMethod === 'POST') {
    try {
      requestBody = await readRequestBody(req);
    } catch (err) {
      if (err?.statusCode === 413) {
        return sendJson(res, 413, {
          success: false,
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Authentication request payload exceeds allowed size.',
        });
      }
      return sendJson(res, 400, {
        success: false,
        code: 'INVALID_REQUEST_BODY',
        message: 'Unable to read authentication request payload.',
      });
    }
    if (requestBody !== undefined && !upstreamHeaders['content-type']) {
      upstreamHeaders['content-type'] = 'application/json';
    }
  }

  const abortController = new AbortController();
  const timer = setTimeout(() => abortController.abort(), DEFAULT_UPSTREAM_TIMEOUT_MS);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  let upstreamResponse;
  try {
    upstreamResponse = await fetch(`${upstreamOrigin}/api/v1/auth/${endpoint}`, {
      method: actualMethod,
      headers: upstreamHeaders,
      body: requestBody,
      redirect: 'manual',
      signal: abortController.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    const timedOut = err?.name === 'AbortError' || err?.name === 'TimeoutError';
    return sendJson(res, timedOut ? 504 : 502, {
      success: false,
      code: timedOut ? 'GATEWAY_TIMEOUT' : 'BAD_GATEWAY',
      message: timedOut
        ? 'Authentication server timed out while waking up. Please retry.'
        : 'Authentication server is temporarily unreachable.',
    });
  } finally {
    clearTimeout(timer);
  }

  const setCookies = extractSetCookies(upstreamResponse.headers);
  if (setCookies.length > 0) {
    res.setHeader('Set-Cookie', setCookies);
  }

  const contentType = upstreamResponse.headers.get('content-type');
  if (contentType) {
    res.setHeader('Content-Type', contentType);
  }
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Vary', 'Origin, Cookie');

  const bodyBuffer = Buffer.from(await upstreamResponse.arrayBuffer());
  res.statusCode = upstreamResponse.status;
  res.end(bodyBuffer);
}
