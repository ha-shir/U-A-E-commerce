import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { setCsrfCookie } from '../middleware/csrf.js';

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiresIn }
  );
}

export async function createRefreshToken(user, req, rememberMe = true) {
  const rawToken = crypto.randomBytes(40).toString('hex');
  const tokenHash = hashToken(rawToken);
  const days = rememberMe ? env.jwt.refreshExpiresDays : 1;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    user: user._id,
    tokenHash,
    expiresAt,
    ip: req.ip || '',
    userAgent: req.get('user-agent') || '',
  });

  return { rawToken, tokenHash, expiresAt };
}

export function setAuthCookies(res, accessToken, refreshRawToken, rememberMe = true) {
  const isHttps = env.isProd || env.isVercel;
  const baseOptions = {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
  };

  res.cookie('accessToken', accessToken, {
    ...baseOptions,
    maxAge: 15 * 60 * 1000,
  });

  const refreshOptions = { ...baseOptions };
  if (rememberMe) {
    refreshOptions.maxAge = env.jwt.refreshExpiresDays * 24 * 60 * 60 * 1000;
  }
  res.cookie('refreshToken', refreshRawToken, refreshOptions);

  setCsrfCookie(res);
}

export function clearAuthCookies(res) {
  const baseOptions = {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie('accessToken', baseOptions);
  res.clearCookie('refreshToken', baseOptions);
  res.clearCookie('csrfToken', {
    httpOnly: false,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
  });
}
