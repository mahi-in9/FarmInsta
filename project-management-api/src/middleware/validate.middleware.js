const { validationResult } = require('express-validator');
const ApiError             = require('../utils/ApiError');

/**
 * validate — placed after any express-validator chain in a route definition.
 *
 * Collects all validation errors and throws a 400 ApiError with the full
 * error list formatted as a single message string.
 *
 * Usage:
 *   router.post('/register', registerValidator, validate, authController.register);
 */
const validate = (req, _res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    // Join all field-level messages into one readable string
    const message = errors
      .array()
      .map((err) => err.msg)
      .join(', ');

    return next(new ApiError(400, message));
  }

  next();
};

module.exports = validate;
