/**
 * ApiError — extends the native Error class to carry an HTTP status code.
 * Throw this anywhere in the codebase; the central error middleware catches it
 * and converts it to a consistent JSON response.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode  HTTP status code (400, 401, 403, 404, 409, 500 …)
   * @param {string} message     Human-readable error message
   */
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // distinguishes thrown ApiErrors from programming bugs

    // Capture the stack trace, excluding the constructor frame
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
