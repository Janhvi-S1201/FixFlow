const ActivityLog = require('../models/ActivityLog');

const logActivity = (entries, session) =>
  ActivityLog.create(entries, { session, ordered: true });

module.exports = { logActivity };
