const ApiError = require('../utils/ApiError');

/**
 * authorize — factory that returns a middleware accepting only users whose
 * role is included in the provided allow-list.
 *
 * Must always be placed AFTER `authenticate` in the route chain because it
 * reads `req.user` which authenticate populates.
 *
 * Usage:
 *   router.get('/admin-only', authenticate, authorize('ADMIN'), handler);
 *   router.post('/projects',  authenticate, authorize('MANAGER', 'ADMIN'), handler);
 *
 * @param   {...string} roles  One or more allowed role strings
 * @returns {Function}         Express middleware
 */
const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user) {
      // Guard: authenticate must run before authorize
      return next(new ApiError(401, 'Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}`
        )
      );
    }

    next();
  };
};

module.exports = { authorize };
