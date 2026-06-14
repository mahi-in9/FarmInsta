const jwt = require('jsonwebtoken');

/**
 * Generates a short-lived JWT access token.
 * Payload contains userId and role for downstream RBAC checks.
 *
 * @param   {string} userId  MongoDB ObjectId as string
 * @param   {string} role    User role enum (USER | MANAGER | ADMIN)
 * @returns {string}         Signed JWT
 */
const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRE || '15m' }
  );
};

/**
 * Generates a long-lived JWT refresh token.
 * Only contains userId — role changes take effect on the next login.
 *
 * @param   {string} userId  MongoDB ObjectId as string
 * @returns {string}         Signed JWT
 */
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRE || '7d' }
  );
};

/**
 * Convenience helper — generates both tokens at once.
 *
 * @param   {string} userId
 * @param   {string} role
 * @returns {{ accessToken: string, refreshToken: string }}
 */
const generateTokenPair = (userId, role) => ({
  accessToken:  generateAccessToken(userId, role),
  refreshToken: generateRefreshToken(userId),
});

module.exports = { generateAccessToken, generateRefreshToken, generateTokenPair };
