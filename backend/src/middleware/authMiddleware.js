import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const CHO_DEMO_USER_ID = '507f1f77bcf86cd799439011';

/**
 * JWT Authentication Middleware
 *
 * Reads:  Authorization: Bearer <token>
 * Sets:   req.user = { id, role }
 * Rejects: missing / invalid / expired / invalidated tokens with 401
 */
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Reject single-purpose / pre-auth tokens (e.g., login OTP or password reset tokens)
    if (decoded.purpose || !decoded.id || !decoded.role) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token. Please log in again.',
      });
    }

    // Preserve CHO evaluation demo token compatibility strictly outside production
    const allowDemoBypass =
      process.env.NODE_ENV !== 'production' && decoded.id === CHO_DEMO_USER_ID;

    if (!allowDemoBypass) {
      const user = await User.findById(decoded.id).select('role status tokenVersion').lean();
      if (!user || user.status === 'inactive') {
        return res.status(401).json({
          success: false,
          message: 'Session is invalid or account is inactive. Please log in again.',
        });
      }

      const tokenVer = decoded.tokenVersion ?? 0;
      const userVer = user.tokenVersion ?? 0;
      if (tokenVer !== userVer) {
        return res.status(401).json({
          success: false,
          message: 'Session expired due to password change. Please log in again.',
        });
      }
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token. Please log in again.',
    });
  }
};
