const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');
const { setAuthCookie, clearAuthCookie } = require('../utils/generateToken');

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const register = asyncHandler(async (req, res) => {
  // Only whitelisted fields are read. Public registration always creates a resident.
  const { name, email, password, phone } = req.body;

  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    phone: phone || '',
    role: ROLES.RESIDENT,
  });

  setAuthCookie(res, user._id);
  res.status(201).json({ success: true, message: 'Account created', data: { user } });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !passwordMatches) throw new AppError(401, 'Invalid email or password');
  if (!user.isActive) throw new AppError(403, 'This account has been deactivated');

  setAuthCookie(res, user._id);
  res.json({ success: true, message: 'Logged in', data: { user } });
});

const getMe = (req, res) => {
  res.json({ success: true, message: 'Current user', data: { user: req.user } });
};

const logout = (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out', data: {} });
};

module.exports = { register, login, getMe, logout };
