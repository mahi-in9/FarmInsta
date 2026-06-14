const express  = require('express');
const router   = express.Router();

const authController          = require('../controllers/auth.controller');
const { registerValidator,
        loginValidator,
        refreshTokenValidator } = require('../validators/auth.validator');
const validate                 = require('../middleware/validate.middleware');

// POST /api/auth/register
router.post('/register', registerValidator, validate, authController.register);

// POST /api/auth/login
router.post('/login', loginValidator, validate, authController.login);

// POST /api/auth/refresh-token
router.post('/refresh-token', refreshTokenValidator, validate, authController.refreshToken);

// POST /api/auth/logout
router.post('/logout', authController.logout);

module.exports = router;
