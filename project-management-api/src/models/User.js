const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

/**
 * Role enum — single source of truth used by both the model and RBAC middleware.
 */
const ROLES = Object.freeze({
  USER:    'USER',
  MANAGER: 'MANAGER',
  ADMIN:   'ADMIN',
});

const userSchema = new mongoose.Schema(
  {
    name: {
      type:      String,
      required:  [true, 'Name is required'],
      trim:      true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type:     String,
      required: [true, 'Email is required'],
      unique:   true,
      lowercase: true,
      trim:     true,
      match:    [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type:      String,
      required:  [true, 'Password is required'],
      minlength: [6,    'Password must be at least 6 characters'],
      select:    false, // never returned in queries unless explicitly requested
    },
    role: {
      type:    String,
      enum:    Object.values(ROLES),
      default: ROLES.USER,
    },
    /**
     * Stores multiple refresh tokens to support concurrent sessions / multiple devices.
     * On logout, the specific token is spliced out; on login, a new one is pushed.
     */
    refreshTokens: {
      type:    [String],
      default: [],
      select:  false,
    },
    isActive: {
      type:    Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// ─── Pre-save hook: hash password whenever it is set or changed ───────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt    = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ─── Instance methods ──────────────────────────────────────────────────────────
/**
 * Constant-time password comparison (timing-safe via bcrypt).
 */
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

/**
 * Strip sensitive fields before any JSON serialisation.
 */
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshTokens;
  delete obj.__v;
  return obj;
};

module.exports        = mongoose.model('User', userSchema);
module.exports.ROLES  = ROLES;
