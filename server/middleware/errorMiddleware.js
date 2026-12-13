const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const notFound = (req, res, next) => next(new AppError(404, 'Route not found'));

const describe = (err) => {
  if (err instanceof AppError) return [err.statusCode, err.message];
  if (err.type === 'entity.parse.failed') return [400, 'Malformed JSON in request body'];
  if (err.type === 'entity.too.large') return [413, 'Request body is too large'];
  if (err.code === 11000) {
    return [409, err.keyPattern?.email ? 'An account with this email already exists' : 'Duplicate record'];
  }
  if (err instanceof mongoose.Error.ValidationError) return [400, 'Invalid data'];
  if (err instanceof mongoose.Error.CastError) return [400, 'Invalid identifier or value'];
  if (err.status >= 400 && err.status < 500) return [err.status, 'Invalid request'];
  return [500, 'Something went wrong. Please try again.'];
};

// Express recognises error middleware by its four arguments.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const [status, message] = describe(err);
  if (status === 500) console.error(err);
  res.status(status).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
