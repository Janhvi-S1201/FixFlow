const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { COOKIE_NAME, verifyToken } = require('../utils/generateToken');

const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw new AppError(401, 'Please log in to continue');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AppError(401, 'Your session is invalid or has expired');
  }

  // Loading the user each time makes deactivation and role changes take effect immediately.
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new AppError(401, 'This account is no longer available');

  req.user = user;
  next();
});

module.exports = { protect };
