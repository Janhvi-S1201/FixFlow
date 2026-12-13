const rateLimit = require('express-rate-limit');

const limiter = (limit, message, extra = {}) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message },
    ...extra,
  });

// Only failed logins count towards the limit.
const createLoginLimiter = () =>
  limiter(10, 'Too many login attempts. Try again in 15 minutes.', { skipSuccessfulRequests: true });

const createRegisterLimiter = () =>
  limiter(20, 'Too many registration attempts. Try again in 15 minutes.');

module.exports = { createLoginLimiter, createRegisterLimiter };
