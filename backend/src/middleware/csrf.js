import crypto from 'crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiResponse.js';

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function setCsrfCookie(res, token = generateCsrfToken()) {
  const isHttps = env.isProd || env.isVercel;
  res.cookie('csrfToken', token, {
    httpOnly: false,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
  });
  return token;
}

/**
 * Double-submit CSRF protection for state-changing requests authenticated via cookies.
 * Skipped for safe methods, webhooks, and requests using Authorization Bearer tokens.
 */
export function verifyCsrf(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.originalUrl.startsWith('/api/v1/webhooks')) return next();
  if (req.headers.authorization?.startsWith('Bearer ')) return next();
  if (!req.cookies?.accessToken) return next();

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new ApiError(403, 'Invalid or missing CSRF token', 'CSRF_INVALID'));
  }
  next();
}
