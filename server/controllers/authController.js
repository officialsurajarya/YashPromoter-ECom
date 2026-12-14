import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import { ApiError, ApiResponse, asyncHandler } from '../utils/helpers.js';
import { sendEmail, emailTemplates } from '../config/mailer.js';

const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'dev_fallback_secret_change_me',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

const sendAuthCookie = (res, token) => {
  const days = Number(process.env.COOKIE_EXPIRE_DAYS) || 7;
  res.cookie('nexapulse_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: days * 24 * 60 * 60 * 1000,
  });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const verificationToken = crypto.randomBytes(32).toString('hex');
  const verificationTokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone: phone || '',
    passwordHash: password,
    role: 'customer',
    verificationToken: verificationTokenHash,
    verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const verifyUrl = `${clientUrl}/verify-email?token=${verificationToken}`;
  const tpl = emailTemplates.verifyEmail(user.name, verifyUrl);
  await sendEmail({ to: user.email, subject: tpl.subject, html: tpl.html }).catch(() => {});

  const token = signToken(user);
  sendAuthCookie(res, token);

  res.status(201).json(
    new ApiResponse(
      201,
      {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isVerified: user.isVerified,
        },
      },
      'Account created successfully. Please check your email to verify your address.'
    )
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  }

  if (user.role === 'admin') {
    await Admin.findOneAndUpdate({ user: user._id }, { lastLoginAt: new Date() });
  }

  const token = signToken(user);
  sendAuthCookie(res, token);

  res.json(
    new ApiResponse(
      200,
      {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isVerified: user.isVerified,
          avatar: user.avatar,
        },
      },
      'Logged in successfully.'
    )
  );
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('nexapulse_token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  res.json(new ApiResponse(200, null, 'Logged out successfully.'));
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw new ApiError(400, 'Verification token is required.');

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    verificationToken: tokenHash,
    verificationExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError(400, 'Invalid or expired verification token.');
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationExpires = undefined;
  await user.save();

  res.json(new ApiResponse(200, null, 'Email verified successfully.'));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  if (user) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${resetToken}`;
    const tpl = emailTemplates.resetPassword(user.name, resetUrl);
    await sendEmail({ to: user.email, subject: tpl.subject, html: tpl.html }).catch(() => {});
  }

  res.json(
    new ApiResponse(
      200,
      null,
      'If an account exists with that email, a password reset link has been sent.'
    )
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) throw new ApiError(400, 'Token and new password are required.');

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token.');
  }

  user.passwordHash = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json(new ApiResponse(200, null, 'Password reset successful. You can now log in.'));
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { credential } = req.body;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new ApiError(503, 'Google OAuth is not configured on this server.');
  }

  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
  const payload = ticket.getPayload();

  let user = await User.findOne({ email: payload.email.toLowerCase() });
  if (!user) {
    user = await User.create({
      name: payload.name,
      email: payload.email.toLowerCase(),
      googleId: payload.sub,
      avatar: payload.picture || '',
      isVerified: true,
      role: 'customer',
    });
  } else if (!user.googleId) {
    user.googleId = payload.sub;
    user.isVerified = true;
    await user.save();
  }

  const token = signToken(user);
  sendAuthCookie(res, token);

  res.json(
    new ApiResponse(200, {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified,
        avatar: user.avatar,
      },
    })
  );
});

export const getMe = asyncHandler(async (req, res) => {
  res.json(new ApiResponse(200, { user: req.user }));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);
  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();

  res.json(
    new ApiResponse(
      200,
      {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isVerified: user.isVerified,
        },
      },
      'Profile updated successfully.'
    )
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (user.passwordHash && !(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = newPassword;
  await user.save();
  res.json(new ApiResponse(200, null, 'Password updated successfully.'));
});
