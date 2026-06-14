const Project  = require('../models/Project');
const ApiError = require('../utils/ApiError');

/**
 * getAllProjects — retrieves all projects with owner name and email populated.
 *
 * @returns {Project[]}
 */
const getAllProjects = async () => {
  return Project.find()
    .populate('owner', 'name email role')
    .sort({ createdAt: -1 });
};

/**
 * getProjectById — fetches a single project; throws 404 if not found.
 *
 * @param   {string} projectId
 * @returns {Project}
 */
const getProjectById = async (projectId) => {
  const project = await Project.findById(projectId).populate('owner', 'name email role');
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  return project;
};

/**
 * createProject — creates a new project owned by the requesting user.
 *
 * @param   {{ title, description }} data
 * @param   {string}                 ownerId  — req.user._id
 * @returns {Project}
 */
const createProject = async ({ title, description }, ownerId) => {
  const project = await Project.create({ title, description, owner: ownerId });
  await project.populate('owner', 'name email role');
  return project;
};

/**
 * updateProject — updates a project; enforces ownership for MANAGERs.
 * ADMINs may update any project.
 *
 * @param   {string} projectId
 * @param   {Object} updates       — fields to update
 * @param   {Object} requestingUser — req.user (has _id and role)
 * @returns {Project}
 */
const updateProject = async (projectId, updates, requestingUser) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  // MANAGERs can only modify their own projects; ADMINs bypass this check
  if (
    requestingUser.role === 'MANAGER' &&
    project.owner.toString() !== requestingUser._id.toString()
  ) {
    throw new ApiError(403, 'Managers can only update their own projects');
  }

  // Whitelist updatable fields
  const allowed = ['title', 'description', 'status'];
  allowed.forEach((field) => {
    if (updates[field] !== undefined) {
      project[field] = updates[field];
    }
  });

  await project.save();
  await project.populate('owner', 'name email role');

  return project;
};

/**
 * deleteProject — hard-deletes a project (ADMIN only — enforced at route level).
 *
 * @param {string} projectId
 */
const deleteProject = async (projectId) => {
  const project = await Project.findByIdAndDelete(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
};

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};
