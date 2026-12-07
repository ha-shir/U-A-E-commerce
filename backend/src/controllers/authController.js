import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import {
  signAccessToken,
  createRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  hashToken,
} from '../services/tokenService.js';
import { sendEmail } from '../services/emailService.js';
import { recordAuditLog } from '../services/auditService.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    permissions: user.permissions,
    status: user.status,
    addresses: user.addresses || [],
    createdAt: user.createdAt,
  };
}

export const registerCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email: normalizedEmail,
    phone,
    passwordHash,
    role: 'customer',
  });

  const accessToken = signAccessToken(user);
  const { rawToken } = await createRefreshToken(user, req);
  setAuthCookies(res, accessToken, rawToken);

  return sendSuccess(res, { user: sanitizeUser(user), accessToken }, 'Registration successful', 201);
});

export const loginCustomer = asyncHandler(async (req, res) => {
  const { email, password, rememberMe = true } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }
  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account has been suspended', 'ACCOUNT_SUSPENDED');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const { rawToken } = await createRefreshToken(user, req, rememberMe);
  setAuthCookies(res, accessToken, rawToken, rememberMe);

  if (['staff', 'super_admin'].includes(user.role)) {
    await recordAuditLog({
      req: { ...req, user },
      action: 'ADMIN_LOGIN',
      resourceType: 'User',
      resourceId: user._id,
      summary: `Admin ${user.email} signed in via unified login`,
    });
  }

  return sendSuccess(res, { user: sanitizeUser(user), accessToken }, 'Login successful');
});

export const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid administrator credentials', 'INVALID_CREDENTIALS');
  }
  if (!['staff', 'super_admin'].includes(user.role)) {
    throw new ApiError(403, 'Administrator access required', 'ADMIN_ACCESS_DENIED');
  }
  if (user.status !== 'active') {
    throw new ApiError(403, 'Administrator account is suspended', 'ACCOUNT_SUSPENDED');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const { rawToken } = await createRefreshToken(user, req);
  setAuthCookies(res, accessToken, rawToken);

  await recordAuditLog({
    req: { ...req, user },
    action: 'ADMIN_LOGIN',
    resourceType: 'User',
    resourceId: user._id,
    summary: `Admin ${user.email} signed in`,
  });

  return sendSuccess(res, { user: sanitizeUser(user), accessToken }, 'Admin login successful');
});

export const refreshSession = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!rawToken) {
    throw new ApiError(401, 'Refresh token missing', 'REFRESH_MISSING');
  }

  const tokenHash = hashToken(rawToken);
  const existing = await RefreshToken.findOne({ tokenHash });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
    if (existing && existing.revokedAt) {
      // Possible token reuse attack: revoke all tokens for this user
      await RefreshToken.updateMany({ user: existing.user }, { revokedAt: new Date() });
    }
    throw new ApiError(401, 'Refresh token is invalid or expired', 'REFRESH_INVALID');
  }

  const user = await User.findById(existing.user);
  if (!user || user.status !== 'active') {
    throw new ApiError(401, 'User account inactive', 'ACCOUNT_INACTIVE');
  }

  // Rotate refresh token
  const { rawToken: nextRaw, tokenHash: nextHash } = await createRefreshToken(user, req);
  existing.revokedAt = new Date();
  existing.replacedByHash = nextHash;
  await existing.save();

  const accessToken = signAccessToken(user);
  setAuthCookies(res, accessToken, nextRaw);

  return sendSuccess(res, { user: sanitizeUser(user), accessToken }, 'Session refreshed');
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.refreshToken;
  if (rawToken) {
    await RefreshToken.findOneAndUpdate(
      { tokenHash: hashToken(rawToken) },
      { revokedAt: new Date() }
    );
  }
  clearAuthCookies(res);
  return sendSuccess(res, null, 'Logged out successfully');
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: sanitizeUser(req.user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = name.trim();
  if (phone !== undefined) req.user.phone = phone.trim();
  await req.user.save();
  return sendSuccess(res, { user: sanitizeUser(req.user) }, 'Profile updated');
});

export const addAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    req.user.addresses.forEach((a) => {
      a.isDefault = false;
    });
  }
  req.user.addresses.push(req.body);
  await req.user.save();
  return sendSuccess(res, { addresses: req.user.addresses }, 'Address added', 201);
});

export const deleteAddress = asyncHandler(async (req, res) => {
  req.user.addresses = req.user.addresses.filter((a) => a._id.toString() !== req.params.addressId);
  await req.user.save();
  return sendSuccess(res, { addresses: req.user.addresses }, 'Address removed');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase().trim() });
  if (user) {
    const rawReset = crypto.randomBytes(32).toString('hex');
    user.resetPasswordTokenHash = hashToken(rawReset);
    user.resetPasswordExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'Reset your Maison Étoffe password',
      text: `Use this token to reset your password: ${rawReset}`,
    });
  }
  return sendSuccess(res, null, 'If an account exists for that email, reset instructions have been sent.');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const tokenHash = hashToken(req.body.token);
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired reset token', 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  await RefreshToken.updateMany({ user: user._id }, { revokedAt: new Date() });
  return sendSuccess(res, null, 'Password updated successfully');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  await RefreshToken.updateMany({ user: user._id }, { revokedAt: new Date() });
  const accessToken = signAccessToken(user);
  const { rawToken } = await createRefreshToken(user, req);
  setAuthCookies(res, accessToken, rawToken);

  return sendSuccess(res, { accessToken }, 'Password changed successfully');
});
