const { body } = require('express-validator');

// Rejects arrays and objects (e.g. {"$ne": null}) before any other rule runs.
const stringField = (name, label) =>
  body(name)
    .custom((value) => typeof value === 'string')
    .withMessage(`${label} is required`)
    .bail();

const email = () =>
  stringField('email', 'Email')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Enter a valid email address')
    .isLength({ max: 254 })
    .withMessage('Email is too long');

// bcrypt ignores everything after 72 bytes.
const fitsBcrypt = (value) => Buffer.byteLength(value, 'utf8') <= 72;

const registerRules = [
  stringField('name', 'Name')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Name must be 2 to 60 characters'),
  email(),
  stringField('password', 'Password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .bail()
    .custom(fitsBcrypt)
    .withMessage('Password is too long')
    .bail()
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Password must include a letter and a number'),
  body('phone')
    .optional({ values: 'falsy' })
    .custom((value) => typeof value === 'string' && /^\+?[0-9\s-]{7,15}$/.test(value.trim()))
    .withMessage('Enter a valid phone number'),
];

const loginRules = [
  email(),
  stringField('password', 'Password')
    .notEmpty()
    .withMessage('Password is required')
    .bail()
    .custom(fitsBcrypt)
    .withMessage('Password is too long'),
];

module.exports = { registerRules, loginRules };
