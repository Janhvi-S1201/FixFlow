const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresHours: Number(process.env.JWT_EXPIRES_HOURS) || 24,
  clientOrigins: (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
  cookieSameSite: (process.env.COOKIE_SAMESITE || 'lax').toLowerCase(),
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  cloudinaryUrl: process.env.CLOUDINARY_URL,
};

env.isProduction = env.nodeEnv === 'production';

// Called at startup so a bad configuration fails immediately and clearly.
env.assertValid = () => {
  const problems = [];
  if (!env.mongoUri) problems.push('MONGODB_URI is missing');
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    problems.push('JWT_SECRET must be at least 32 characters');
  }
  if (!['lax', 'strict', 'none'].includes(env.cookieSameSite)) {
    problems.push('COOKIE_SAMESITE must be lax, strict or none');
  }
  if (problems.length) {
    throw new Error(`Invalid configuration (see .env.example):\n - ${problems.join('\n - ')}`);
  }
};

module.exports = env;
