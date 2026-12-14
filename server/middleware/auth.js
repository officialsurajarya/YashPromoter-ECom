import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import { ApiError } from '../utils/helpers.js';

const getTokenFromRequest = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return req.headers.authorization.split(' ')[1];
  }
  if (req.cookies && req.cookies.nexapulse_token) {
    return req.cookies.nexapulse_token;
  }
  return null;
};

export const protect = async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_fallback_secret_change_me');
    const user = await User.findById(decoded.id).select('-passwordHash');

    if (!user || !user.isActive) {
      return next(new ApiError(401, 'Account is invalid or deactivated.'));
    }

    req.user = user;
    next();
  } catch (err) {
    return next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_fallback_secret_change_me');
      const user = await User.findById(decoded.id).select('-passwordHash');
      if (user && user.isActive) {
        req.user = user;
      }
    }
  } catch {
    // Guest request proceeds without req.user
  }
  next();
};

export const authorizeAdmin = async (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ApiError(403, 'Access denied. Admin privileges required.'));
  }
  const adminProfile = await Admin.findOne({ user: req.user._id, isActive: true });
  req.adminProfile = adminProfile;
  next();
};
