const { body, param, query } = require('express-validator');

const isString = (value) => typeof value === 'string';

// Trimmed string with length bounds; arrays and objects are rejected.
const text = (name, label, min, max, { optional = false } = {}) => {
  const chain = body(name);
  if (optional) chain.optional();
  return chain
    .custom(isString).withMessage(`${label} is required`).bail()
    .trim()
    .isLength({ min, max }).withMessage(`${label} must be ${min} to ${max} characters`);
};

const oneOf = (location, name, allowed) =>
  location(name)
    .custom((value) => isString(value) && allowed.includes(value))
    .withMessage(`${name} must be one of: ${allowed.join(', ')}`);

const idParam = param('id').isMongoId().withMessage('Invalid id');

const pageRules = [
  query('page').optional().isInt({ min: 1, max: 100000 }).withMessage('Invalid page'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50'),
  query('search').optional().custom((v) => isString(v) && v.length <= 100).withMessage('Invalid search'),
];

module.exports = { text, oneOf, idParam, pageRules, isString };
