const express = require('express');
const { register, login, getMe, logout } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { createLoginLimiter, createRegisterLimiter } = require('../middleware/rateLimitMiddleware');
const validate = require('../middleware/validateMiddleware');
const { registerRules, loginRules } = require('../validators/authValidator');

const createAuthRoutes = () => {
  const router = express.Router();

  router.post('/register', createRegisterLimiter(), registerRules, validate, register);
  router.post('/login', createLoginLimiter(), loginRules, validate, login);
  router.get('/me', protect, getMe);
  // No protect: clearing an expired session should still succeed.
  router.post('/logout', logout);

  return router;
};

module.exports = createAuthRoutes;
