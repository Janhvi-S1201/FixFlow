const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  return res.status(400).json({
    success: false,
    message: 'Invalid input',
    errors: result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg })),
  });
};

module.exports = validate;
