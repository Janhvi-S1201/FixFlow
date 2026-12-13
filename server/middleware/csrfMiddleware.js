const env = require('../config/env');
const AppError = require('../utils/AppError');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Cookie auth needs CSRF protection. A cross-site page cannot send a custom header
// without a CORS preflight, which only approved origins pass.
const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  const trustedOrigin = !origin || env.clientOrigins.includes(origin);

  if (req.get('x-requested-with') !== 'FixFlow' || !trustedOrigin) {
    return next(new AppError(403, 'Request blocked by security policy'));
  }
  return next();
};

module.exports = csrfProtection;
