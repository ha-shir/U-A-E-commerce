import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/apiResponse.js';

function extractAccessToken(req) {
  if (req.cookies?.accessToken) return req.cookies.accessToken;
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.accessSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired access token', 'TOKEN_INVALID');
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.status !== 'active') {
    throw new ApiError(401, 'Account unavailable or suspended', 'ACCOUNT_INACTIVE');
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.jwt.accessSecret);
    const user = await User.findById(decoded.sub);
    if (user && user.status === 'active') {
      req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
});

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Insufficient role privileges', 'FORBIDDEN'));
    }
    next();
  };
}

export function requireAdmin(req, res, next) {
  return requireRole('staff', 'super_admin')(req, res, next);
}

export function requirePermission(permission) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (req.user.role === 'super_admin') return next();
    if (req.user.role === 'staff' && req.user.permissions.includes(permission)) {
      return next();
    }
    return next(new ApiError(403, `Missing permission: ${permission}`, 'FORBIDDEN'));
  };
}
