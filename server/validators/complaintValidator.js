const { body, query } = require('express-validator');
const { text, oneOf, idParam, pageRules, isString } = require('./common');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../utils/constants');

const fields = (options) => [
  text('title', 'Title', 5, 120, options),
  text('description', 'Description', 10, 2000, options),
  text('building', 'Building', 1, 60, options),
  text('floor', 'Floor', 1, 20, options),
  text('room', 'Room number', 1, 20, options),
];

const createRules = [
  ...fields(),
  oneOf(body, 'category', CATEGORIES),
  oneOf(body, 'priority', PRIORITIES).optional(),
];

const updateRules = [
  idParam,
  ...fields({ optional: true }),
  oneOf(body, 'category', CATEGORIES).optional(),
  oneOf(body, 'priority', PRIORITIES).optional(),
];

const dateQuery = (name) =>
  query(name).optional()
    .custom((v) => isString(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
      && new Date(v).toISOString().startsWith(v))
    .withMessage(`${name} must be a real date as YYYY-MM-DD`);

const listRules = [
  ...pageRules,
  oneOf(query, 'status', STATUSES).optional(),
  oneOf(query, 'category', CATEGORIES).optional(),
  oneOf(query, 'priority', PRIORITIES).optional(),
  oneOf(query, 'sort', ['newest', 'oldest', 'priority', 'due']).optional(),
  oneOf(query, 'overdue', ['true', 'false']).optional(),
  query('assignedTo').optional().isMongoId().withMessage('Invalid technician id'),
  dateQuery('from'),
  dateQuery('to'),
];

const assignRules = [idParam, body('technicianId').custom(isString).bail().isMongoId().withMessage('Choose a technician')];

const optionalNote = text('note', 'Note', 3, 500, { optional: true });

const statusRules = [
  idParam,
  oneOf(body, 'status', STATUSES).optional(),
  optionalNote,
  body().custom((value) => Boolean(value?.status || value?.note)).withMessage('Send a status or a note'),
];

const rejectRules = [idParam, text('reason', 'Reason', 5, 500)];
const reopenRules = [idParam, text('reason', 'Reason', 5, 500)];

const feedbackRules = [
  idParam,
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1 to 5').toInt(),
  text('comment', 'Comment', 0, 500, { optional: true }),
];

const priorityRules = [idParam, oneOf(body, 'priority', PRIORITIES)];

module.exports = {
  createRules, updateRules, listRules, assignRules, statusRules,
  rejectRules, reopenRules, feedbackRules, priorityRules, idParam,
};
