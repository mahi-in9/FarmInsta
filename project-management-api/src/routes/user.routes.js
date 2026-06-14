const express  = require('express');
const router   = express.Router();

const userController                      = require('../controllers/user.controller');
const { authenticate }                    = require('../middleware/auth.middleware');
const { authorize }                       = require('../middleware/role.middleware');
const { changeRoleValidator }             = require('../validators/project.validator');
const validate                            = require('../middleware/validate.middleware');

// All routes below require a valid access token
router.use(authenticate);

// GET  /api/users/profile  — own profile (any authenticated role)
router.get('/profile', userController.getProfile);

// PUT  /api/users/profile  — update own profile (any authenticated role)
router.put('/profile', userController.updateProfile);

// GET  /api/users           — list all users (ADMIN only)
router.get('/', authorize('ADMIN'), userController.getAllUsers);

// PATCH /api/users/:id/role — change user role (ADMIN only)
router.patch(
  '/:id/role',
  authorize('ADMIN'),
  changeRoleValidator,
  validate,
  userController.changeUserRole
);

module.exports = router;
