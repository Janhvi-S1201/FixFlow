const Notification = require('../models/Notification');
const User = require('../models/User');
const { ROLES } = require('../utils/constants');

const adminIds = async (session) => {
  const admins = await User.find({ role: ROLES.ADMIN, isActive: true }, '_id', { session });
  return admins.map((admin) => admin._id);
};

// Creates one notification per recipient, never for the person who did the action.
const notify = async ({ recipients, actorId, complaint, type, message }, session) => {
  const unique = new Set(recipients.filter(Boolean).map(String));
  unique.delete(String(actorId));
  if (!unique.size) return;

  await Notification.insertMany(
    [...unique].map((userId) => ({
      userId, complaintId: complaint._id, type, message: message.slice(0, 300),
    })),
    { session }
  );
};

module.exports = { notify, adminIds };
