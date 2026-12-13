const mongoose = require('mongoose');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;
const requiredText = (max) => ({ type: String, required: true, trim: true, maxlength: max });

const complaintSchema = new mongoose.Schema(
  {
    title: { ...requiredText(120), minlength: 5 },
    description: { ...requiredText(2000), minlength: 10 },
    category: { type: String, enum: CATEGORIES, required: true },
    priority: { type: String, enum: PRIORITIES, default: 'Medium', index: true },
    status: { type: String, enum: STATUSES, default: 'Pending', index: true },
    reportedBy: { type: ObjectId, ref: 'User', required: true, index: true },
    assignedTo: { type: ObjectId, ref: 'User', default: null, index: true },
    location: {
      building: requiredText(60),
      floor: requiredText(20),
      room: requiredText(20),
    },
    // Derived from priority: priorityRank allows sorting, dueAt drives "overdue"
    priorityRank: { type: Number, default: 2 },
    dueAt: { type: Date, required: true },
    reopenCount: { type: Number, default: 0 },
    deletedAt: { type: Date, default: null }, // soft delete keeps the history intact
    imageUrl: { type: String, default: '' },
    resolutionNotes: { type: String, trim: true, maxlength: 2000, default: '' },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: '' },
    resolvedAt: { type: Date, default: null },
    // Supports POST /api/complaints/:id/feedback
    feedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true, maxlength: 500 },
      submittedAt: Date,
    },
  },
  { timestamps: true }
);

complaintSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
