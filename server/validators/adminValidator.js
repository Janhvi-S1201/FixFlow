const { body } = require('express-validator');
const { pageRules, idParam } = require('./common');

const technicianStatusRules = [
  idParam,
  body('isActive').isBoolean({ strict: true }).withMessage('isActive must be true or false'),
];

module.exports = { technicianStatusRules, userListRules: pageRules };
