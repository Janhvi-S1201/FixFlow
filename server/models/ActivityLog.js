const mongoose = require('mongoose');

const { ObjectId, Mixed } = mongoose.Schema.Types;

const activityLogSchema = new mongoose.Schema(
  {
    complaintId: { type: ObjectId, ref: 'Complaint', required: true, immutable: true },
    performedBy: { type: ObjectId, ref: 'User', required: true, immutable: true },
    action: { type: String, required: true, immutable: true },
    previousValue: { type: Mixed, default: null, immutable: true },
    newValue: { type: Mixed, default: null, immutable: true },
    note: { type: String, trim: true, maxlength: 2000, default: '', immutable: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activityLogSchema.index({ complaintId: 1, createdAt: 1 });

// Append-only: block changes and deletions made through the model.
const reject = () => {
  throw new Error('Activity logs are append-only');
};
activityLogSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace',
    'findOneAndDelete', 'deleteMany'],
  reject
);
activityLogSchema.pre('deleteOne', { document: true, query: true }, reject);
activityLogSchema.pre('save', function onlyInsert() {
  if (!this.isNew) reject();
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
