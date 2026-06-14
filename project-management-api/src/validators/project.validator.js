const { body, param } = require('express-validator');
const { ROLES }       = require('../models/User');

/**
 * Validation chain for POST /api/projects (create)
 */
const createProjectValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Project title is required')
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Project description is required')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),
];

/**
 * Validation chain for PUT /api/projects/:id (update)
 * All fields optional on update — but at least one must be provided.
 */
const updateProjectValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid project ID'),

  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),

  body('status')
    .optional()
    .isIn(['ACTIVE', 'COMPLETED', 'ARCHIVED'])
    .withMessage('Status must be one of: ACTIVE, COMPLETED, ARCHIVED'),
];

/**
 * Validation for role change — used by PATCH /api/users/:id/role
 */
const changeRoleValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID'),

  body('role')
    .notEmpty()
    .withMessage('Role is required')
    .isIn(Object.values(ROLES))
    .withMessage(`Role must be one of: ${Object.values(ROLES).join(', ')}`),
];

module.exports = { createProjectValidator, updateProjectValidator, changeRoleValidator };
