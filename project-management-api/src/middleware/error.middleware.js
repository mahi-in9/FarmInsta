const ApiError = require('../utils/ApiError');

/**
 * notFound — catches requests that fell through all routes without a match.
 * Converts them into a 404 ApiError and passes to errorHandler.
 */
const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * errorHandler — Express 4-argument error middleware (must have exactly 4 params).
 *
 * Handles:
 *   ApiError instances → use their statusCode + message
 *   Mongoose CastError (invalid ObjectId) → 400
 *   Mongoose Validation error → 400
 *   Mongoose duplicate key (E11000) → 409
 *   JWT errors → 401
 *   Everything else → 500
 *
 * Always returns: { success: false, message: "..." }
 * In development, also includes the stack trace.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message    = err.message   || 'Internal Server Error';

  // ─── Mongoose: bad ObjectId ──────────────────────────────────────────────
  if (err.name === 'CastError') {
    statusCode = 400;
    message    = `Invalid ${err.path}: ${err.value}`;
  }

  // ─── Mongoose: schema validation failures ────────────────────────────────
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message    = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // ─── Mongoose: duplicate key (unique constraint) ─────────────────────────
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message    = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  }

  // ─── JWT errors (caught here if not caught in middleware) ────────────────
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message    = 'Invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message    = 'Token has expired';
  }

  // Log unexpected server errors
  if (statusCode === 500) {
    console.error('[Server Error]', err);
  }

  const response = {
    success: false,
    message,
  };

  // Expose stack trace only in development
  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = { notFound, errorHandler };
