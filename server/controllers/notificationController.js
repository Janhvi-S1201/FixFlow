const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, pageInfo } = require('../utils/query');

const list = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  const paging = getPagination(req.query);
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1, _id: -1 }).skip(paging.skip).limit(paging.limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);
  res.json({
    success: true,
    message: 'Notifications',
    data: { items, unreadCount, pagination: pageInfo(paging, total) },
  });
});

const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { returnDocument: 'after' }
  );
  if (!notification) throw new AppError(404, 'Notification not found');
  res.json({ success: true, message: 'Marked as read', data: { notification } });
});

const markAllRead = asyncHandler(async (req, res) => {
  const { modifiedCount } = await Notification.updateMany(
    { userId: req.user._id, isRead: false }, { isRead: true }
  );
  res.json({ success: true, message: 'All marked as read', data: { updated: modifiedCount } });
});

module.exports = { list, markRead, markAllRead };
