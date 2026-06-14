const authService = require('../services/auth.service');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user account
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const { user, accessToken, refreshToken } = await authService.registerUser({
      name,
      email,
      password,
      role: role || 'USER', // default to USER if not provided
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      accessToken,
      refreshToken,
      user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and return token pair
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { user, accessToken, refreshToken } = await authService.loginUser({
      email,
      password,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      accessToken,
      refreshToken,
      user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/auth/refresh-token
 * @desc    Rotate refresh token and issue a new access token
 * @access  Public (requires valid refresh token in body)
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    const { accessToken, refreshToken: newRefreshToken } =
      await authService.refreshTokens(token);

    res.status(200).json({
      success: true,
      message: 'Tokens refreshed successfully',
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/auth/logout
 * @desc    Invalidate the provided refresh token
 * @access  Public (requires refresh token in body)
 */
const logout = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    await authService.logoutUser(token);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refreshToken, logout };
