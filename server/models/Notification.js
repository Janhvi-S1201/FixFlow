const mongoose = require('mongoose');
const { NOTIFICATION_TYPES } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true },
    complaintId: { type: ObjectId, ref: 'Complaint', required: true },
    message: { type: String, required: true, trim: true, maxlength: 300 },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
