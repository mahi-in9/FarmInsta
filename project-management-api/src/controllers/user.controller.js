const User     = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * @route   GET /api/users/profile
 * @desc    Get the authenticated user's profile
 * @access  USER | MANAGER | ADMIN
 */
const getProfile = async (req, res, next) => {
  try {
    // req.user is already populated by authenticate middleware
    res.status(200).json({
      success: true,
      user:    req.user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   PUT /api/users/profile
 * @desc    Update the authenticated user's name (email/role not self-updatable)
 * @access  USER | MANAGER | ADMIN
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || name.trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters');
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name: name.trim() },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user:    updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/users
 * @desc    List all users in the system
 * @access  ADMIN only
 */
const getAllUsers = async (req, res, next) => {
  try {
    const page  = Math.max(parseInt(req.query.page)  || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip  = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find()
        .select('-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(),
    ]);

    res.status(200).json({
      success:    true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      users,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   PATCH /api/users/:id/role
 * @desc    Change a user's role
 * @access  ADMIN only
 */
const changeUserRole = async (req, res, next) => {
  try {
    const { id }   = req.params;
    const { role } = req.body;

    // Prevent admin from demoting themselves
    if (id === req.user._id.toString()) {
      throw new ApiError(400, 'Admins cannot change their own role');
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}`,
      user,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, getAllUsers, changeUserRole };
