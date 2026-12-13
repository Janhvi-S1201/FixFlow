const jwt = require('jsonwebtoken');
const env = require('../config/env');

const COOKIE_NAME = 'fixflow_token';

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProduction || env.cookieSameSite === 'none',
  sameSite: env.cookieSameSite,
  path: '/',
});

// The token carries only the user id; role and status are read from the database per request.
const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresHours * 3600,
  });

const verifyToken = (token) => jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });

const setAuthCookie = (res, userId) =>
  res.cookie(COOKIE_NAME, signToken(userId), {
    ...cookieOptions(),
    maxAge: env.jwtExpiresHours * 3600 * 1000,
  });

const clearAuthCookie = (res) => res.clearCookie(COOKIE_NAME, cookieOptions());

module.exports = { COOKIE_NAME, signToken, verifyToken, setAuthCookie, clearAuthCookie };
