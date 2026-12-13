const ROLES = Object.freeze({ RESIDENT: 'resident', ADMIN: 'admin', TECHNICIAN: 'technician' });

const CATEGORIES = Object.freeze([
  'Electrical', 'Plumbing', 'Cleaning', 'Furniture',
  'Internet', 'Water Supply', 'Air Conditioning', 'Other',
]);

const PRIORITIES = Object.freeze(['Low', 'Medium', 'High', 'Urgent']);

const STATUSES = Object.freeze([
  'Pending', 'Assigned', 'Accepted', 'In Progress', 'Resolved', 'Reopened', 'Rejected',
]);

const NOTIFICATION_TYPES = Object.freeze([
  'assigned', 'accepted', 'rejected', 'status_changed', 'resolved', 'reopened',
]);

const STATUS = Object.freeze({
  PENDING: 'Pending', ASSIGNED: 'Assigned', ACCEPTED: 'Accepted', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', REOPENED: 'Reopened', REJECTED: 'Rejected',
});

// Hours allowed before an unresolved complaint counts as overdue
const SLA_HOURS = Object.freeze({ Urgent: 24, High: 48, Medium: 72, Low: 168 });

const REOPEN_WINDOW_DAYS = 7;
const MAX_REOPENS = 3;

module.exports = {
  ROLES, CATEGORIES, PRIORITIES, STATUSES, STATUS, NOTIFICATION_TYPES,
  SLA_HOURS, REOPEN_WINDOW_DAYS, MAX_REOPENS,
};
