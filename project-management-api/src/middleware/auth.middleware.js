const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * authenticate — verifies the JWT access token from the Authorization header.
 *
 * On success, attaches the full user document to `req.user` so that
 * downstream handlers have access to the role without an extra DB query.
 *
 * Token format expected:
 *   Authorization: Bearer <access_token>
 */
const authenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Access token missing or malformed');
    }

    const token = authHeader.split(' ')[1];

    // Verify signature and expiry
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Access token has expired — please refresh');
      }
      throw new ApiError(401, 'Invalid access token');
    }

    // Fetch user — ensures the account still exists and is active
    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new ApiError(401, 'User belonging to this token no longer exists');
    }

    if (!user.isActive) {
      throw new ApiError(401, 'This account has been deactivated');
    }

    req.user = user; // attach user document to request
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate };
