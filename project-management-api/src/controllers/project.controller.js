const projectService = require('../services/project.service');

/**
 * @route   GET /api/projects
 * @desc    Get all projects
 * @access  USER | MANAGER | ADMIN
 */
const getProjects = async (req, res, next) => {
  try {
    const projects = await projectService.getAllProjects();

    res.status(200).json({
      success: true,
      total:   projects.length,
      projects,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/projects/:id
 * @desc    Get a single project by ID
 * @access  USER | MANAGER | ADMIN
 */
const getProject = async (req, res, next) => {
  try {
    const project = await projectService.getProjectById(req.params.id);

    res.status(200).json({
      success: true,
      project,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/projects
 * @desc    Create a new project
 * @access  MANAGER | ADMIN
 */
const createProject = async (req, res, next) => {
  try {
    const { title, description } = req.body;

    const project = await projectService.createProject(
      { title, description },
      req.user._id
    );

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   PUT /api/projects/:id
 * @desc    Update a project (owner MANAGER or ADMIN)
 * @access  MANAGER (own) | ADMIN (any)
 */
const updateProject = async (req, res, next) => {
  try {
    const project = await projectService.updateProject(
      req.params.id,
      req.body,
      req.user
    );

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   DELETE /api/projects/:id
 * @desc    Delete a project
 * @access  ADMIN only
 */
const deleteProject = async (req, res, next) => {
  try {
    await projectService.deleteProject(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProjects, getProject, createProject, updateProject, deleteProject };
