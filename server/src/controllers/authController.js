const crypto = require('crypto');
const User = require('../models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/generateToken');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');

// ─── Cookie config ──────────────────────────────────────────────────
const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  // Frontend and API live on different Vercel domains in production, so the
  // refresh cookie must be SameSite=None (strict/lax would never be sent).
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
});

// ─── Helpers ────────────────────────────────────────────────────────
const generateAndSaveTokens = async (user) => {
  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// ─── POST /api/auth/register ────────────────────────────────────────
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw ApiError.conflict('Email already registered');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'customer',
  });

  const { accessToken, refreshToken } = await generateAndSaveTokens(user);

  res.cookie('refreshToken', refreshToken, getCookieOptions());

  return ApiResponse.created(
    {
      user: sanitizeUser(user),
      accessToken,
    },
    'Registration successful'
  ).send(res);
});

// ─── POST /api/auth/login ───────────────────────────────────────────
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Account is deactivated');
  }

  if (user.isBlocked) {
    throw ApiError.forbidden(
      'Account is blocked. Please contact support.'
    );
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const { accessToken, refreshToken } = await generateAndSaveTokens(user);

  res.cookie('refreshToken', refreshToken, getCookieOptions());

  return ApiResponse.success(
    {
      user: sanitizeUser(user),
      accessToken,
    },
    'Login successful'
  ).send(res);
});

// ─── POST /api/auth/logout ──────────────────────────────────────────
const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.cookies;

  if (refreshToken) {
    // Clear the stored refresh token if it matches
    const user = await User.findOne({ refreshToken });
    if (user) {
      user.refreshToken = null;
      await user.save({ validateBeforeSave: false });
    }
  }

  res.clearCookie('refreshToken', getCookieOptions());

  return ApiResponse.success(null, 'Logged out successfully').send(res);
});

// ─── POST /api/auth/refresh-token ───────────────────────────────────
const refreshTokenHandler = asyncHandler(async (req, res) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) {
    throw ApiError.unauthorized('No refresh token provided');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  // refreshToken has `select: false` on the schema, so it must be explicitly
  // selected here — otherwise it's `undefined` and every refresh fails with
  // "Refresh token mismatch", logging users out on every page reload.
  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user) {
    throw ApiError.unauthorized('User not found');
  }

  // Compare the stored refresh token
  if (user.refreshToken !== refreshToken) {
    throw ApiError.unauthorized('Refresh token mismatch — session invalidated');
  }

  // Rotate tokens
  const tokens = await generateAndSaveTokens(user);

  res.cookie('refreshToken', tokens.refreshToken, getCookieOptions());

  return ApiResponse.success(
    {
      accessToken: tokens.accessToken,
      user: sanitizeUser(user),
    },
    'Token refreshed'
  ).send(res);
});

// ─── POST /api/auth/forgot-password ─────────────────────────────────
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  // Always return the same message — don't reveal whether email exists
  if (!user) {
    return ApiResponse.success(
      null,
      'If an account with that email exists, a reset link has been sent'
    ).send(res);
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  await user.save({ validateBeforeSave: false });

  // FYP: no email provider — log the reset link to the server console.
  // The vendor just pastes it from the terminal during the demo.
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  console.log(`[DEV] Password reset URL for ${email}: ${resetUrl}`);

  return ApiResponse.success(
    null,
    'If an account with that email exists, a reset link has been sent'
  ).send(res);
});

// ─── POST /api/auth/reset-password/:token ───────────────────────────
const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    throw ApiError.badRequest('Invalid or expired reset token');
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.passwordChangedAt = new Date();
  user.refreshToken = null; // invalidate all existing sessions
  await user.save();

  return ApiResponse.success(null, 'Password reset successful. Please log in.').send(res);
});

module.exports = {
  register,
  login,
  logout,
  refreshToken: refreshTokenHandler,
  forgotPassword,
  resetPassword,
};
