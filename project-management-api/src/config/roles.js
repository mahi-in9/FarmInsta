/**
 * Re-exports ROLES from the User model so any file can import from
 * either location without circular-dependency risk.
 *
 * Usage:
 *   const { ROLES } = require('../config/roles');
 *   const { ROLES } = require('../models/User');   // both work
 */
const { ROLES } = require('../models/User');
module.exports  = { ROLES };
