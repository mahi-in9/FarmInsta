const express  = require('express');
const router   = express.Router();

const projectController                          = require('../controllers/project.controller');
const { authenticate }                           = require('../middleware/auth.middleware');
const { authorize }                              = require('../middleware/role.middleware');
const { createProjectValidator,
        updateProjectValidator }                 = require('../validators/project.validator');
const validate                                   = require('../middleware/validate.middleware');

// All project routes require authentication
router.use(authenticate);

// GET  /api/projects      — all authenticated users can list projects
router.get('/', projectController.getProjects);

// GET  /api/projects/:id  — all authenticated users can view a project
router.get('/:id', projectController.getProject);

// POST /api/projects      — MANAGER and ADMIN can create projects
router.post(
  '/',
  authorize('MANAGER', 'ADMIN'),
  createProjectValidator,
  validate,
  projectController.createProject
);

// PUT  /api/projects/:id  — MANAGER (owner only) or ADMIN
// Ownership check is enforced inside projectService.updateProject
router.put(
  '/:id',
  authorize('MANAGER', 'ADMIN'),
  updateProjectValidator,
  validate,
  projectController.updateProject
);

// DELETE /api/projects/:id — ADMIN only
router.delete('/:id', authorize('ADMIN'), projectController.deleteProject);

module.exports = router;
