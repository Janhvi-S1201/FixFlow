const AppError = require('../utils/AppError');

// Use after protect: router.get('/x', protect, authorize(ROLES.ADMIN), handler)
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return next(new AppError(401, 'Please log in to continue'));
  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError(403, 'You do not have permission to perform this action'));
  }
  return next();
};

module.exports = { authorize };
