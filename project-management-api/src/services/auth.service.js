const jwt                  = require('jsonwebtoken');
const User                 = require('../models/User');
const { generateTokenPair } = require('../utils/generateTokens');
const ApiError             = require('../utils/ApiError');

/**
 * registerUser — creates a new user account.
 *
 * @param   {{ name, email, password }} data
 * @returns {{ user, accessToken, refreshToken }}
 */
const registerUser = async ({ name, email, password, role }) => {
  // Check for duplicate email before attempting to save
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password });

  const { accessToken, refreshToken } = generateTokenPair(
    user._id.toString(),
    user.role
  );

  // Persist the refresh token (model field is an array — supports multi-device)
  await User.findByIdAndUpdate(user._id, {
    $push: { refreshTokens: refreshToken },
  });

  return { user, accessToken, refreshToken };
};

/**
 * loginUser — validates credentials and issues a token pair.
 *
 * @param   {{ email, password }} data
 * @returns {{ user, accessToken, refreshToken }}
 */
const loginUser = async ({ email, password }) => {
  // Explicitly select password (select:false on schema)
  const user = await User.findOne({ email }).select('+password +refreshTokens');

  if (!user || !(await user.comparePassword(password))) {
    // Identical message prevents user enumeration
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'This account has been deactivated');
  }

  const { accessToken, refreshToken } = generateTokenPair(
    user._id.toString(),
    user.role
  );

  // Push new token into the array (old tokens from other devices remain valid)
  user.refreshTokens.push(refreshToken);
  await user.save({ validateBeforeSave: false });

  return { user, accessToken, refreshToken };
};

/**
 * refreshTokens — validates a refresh token and rotates the token pair.
 * Implements refresh token rotation: old token is invalidated, new pair issued.
 *
 * @param   {string} token  The incoming refresh token from the client
 * @returns {{ accessToken, refreshToken }}
 */
const refreshTokens = async (token) => {
  if (!token) {
    throw new ApiError(400, 'Refresh token is required');
  }

  // Verify signature and expiry
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    throw new ApiError(401, err.name === 'TokenExpiredError'
      ? 'Refresh token has expired — please log in again'
      : 'Invalid refresh token'
    );
  }

  // Fetch user including stored refresh tokens
  const user = await User.findById(decoded.userId).select('+refreshTokens');
  if (!user) {
    throw new ApiError(401, 'User not found');
  }

  // Validate that this exact token is still trusted (detect token reuse)
  if (!user.refreshTokens.includes(token)) {
    // Possible token reuse attack — invalidate ALL sessions
    user.refreshTokens = [];
    await user.save({ validateBeforeSave: false });
    throw new ApiError(401, 'Refresh token has already been used. Please log in again');
  }

  // Token rotation: remove old token, issue new pair
  const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(
    user._id.toString(),
    user.role
  );

  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  user.refreshTokens.push(newRefreshToken);
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken: newRefreshToken };
};

/**
 * logoutUser — removes the provided refresh token from the user's list.
 * The client is responsible for discarding the access token on their end.
 *
 * @param {string} token  The refresh token to invalidate
 */
const logoutUser = async (token) => {
  if (!token) {
    throw new ApiError(400, 'Refresh token is required');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    // If token is already expired/invalid, there is nothing to remove — succeed silently
    return;
  }

  await User.findByIdAndUpdate(decoded.userId, {
    $pull: { refreshTokens: token },
  });
};

module.exports = { registerUser, loginUser, refreshTokens, logoutUser };
