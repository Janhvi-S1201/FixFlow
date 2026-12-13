const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { ROLES, STATUS, STATUSES, CATEGORIES, PRIORITIES } = require('../utils/constants');

const active = { deletedAt: null };

// Returns every label, with zero where there is no data.
const countBy = async (field, labels, match = {}) => {
  const rows = await Complaint.aggregate([
    { $match: { ...active, ...match } },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map((r) => [r._id, r.count]));
  return labels.map((label) => ({ label, count: counts.get(label) || 0 }));
};

const statusSummary = async (match = {}) => {
  const byStatus = await countBy('status', STATUSES, match);
  const overdue = await Complaint.countDocuments({
    ...active, ...match, status: { $ne: STATUS.RESOLVED }, dueAt: { $lt: new Date() },
  });
  return {
    total: byStatus.reduce((sum, s) => sum + s.count, 0),
    byStatus: Object.fromEntries(byStatus.map((s) => [s.label, s.count])),
    overdue,
  };
};

const workload = async () => {
  const [technicians, rows] = await Promise.all([
    User.find({ role: ROLES.TECHNICIAN }).sort({ name: 1 }),
    Complaint.aggregate([
      { $match: { ...active, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          open: { $sum: { $cond: [{ $in: ['$status', [STATUS.ASSIGNED, STATUS.ACCEPTED, STATUS.IN_PROGRESS]] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', STATUS.RESOLVED] }, 1, 0] } },
        },
      },
    ]),
  ]);
  const byId = new Map(rows.map((r) => [String(r._id), r]));
  return technicians.map((t) => ({
    ...t.toJSON(),
    openTasks: byId.get(String(t._id))?.open || 0,
    resolvedTasks: byId.get(String(t._id))?.resolved || 0,
  }));
};

const monthlyTrend = async (months = 6) => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const rows = await Complaint.aggregate([
    { $match: { ...active, createdAt: { $gte: start } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map((r) => [r._id, r.count]));
  return Array.from({ length: months }, (_, i) => {
    const month = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1))
      .toISOString().slice(0, 7);
    return { month, count: counts.get(month) || 0 };
  });
};

const resolutionStats = async () => {
  const [row] = await Complaint.aggregate([
    { $match: { ...active, status: STATUS.RESOLVED } },
    {
      $group: {
        _id: null,
        resolved: { $sum: 1 },
        averageMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
        averageRating: { $avg: '$feedback.rating' },
      },
    },
  ]);
  const round = (n) => (n == null ? null : Math.round(n * 10) / 10);
  return {
    resolved: row?.resolved || 0,
    averageResolutionHours: row ? round(row.averageMs / 3600000) : null,
    averageRating: round(row?.averageRating),
  };
};

const analytics = async () => {
  const [byStatus, byCategory, byPriority, monthly, technicians, resolution] = await Promise.all([
    countBy('status', STATUSES),
    countBy('category', CATEGORIES),
    countBy('priority', PRIORITIES),
    monthlyTrend(),
    workload(),
    resolutionStats(),
  ]);
  return {
    byStatus, byCategory, byPriority, monthly, resolution,
    workload: technicians.map(({ name, openTasks, resolvedTasks }) => ({ name, openTasks, resolvedTasks })),
  };
};

module.exports = { statusSummary, workload, analytics };
