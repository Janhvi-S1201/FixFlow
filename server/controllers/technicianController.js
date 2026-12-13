const Complaint = require('../models/Complaint');
const service = require('../services/complaintService');
const { statusSummary } = require('../services/statsService');
const asyncHandler = require('../utils/asyncHandler');
const { STATUS } = require('../utils/constants');

const dashboard = asyncHandler(async (req, res) => {
  const open = [STATUS.ASSIGNED, STATUS.ACCEPTED, STATUS.IN_PROGRESS];
  const [{ total, byStatus, overdue }, openTasks] = await Promise.all([
    statusSummary({ assignedTo: req.user._id }),
    Complaint.find({ ...service.scopeFor(req.user), status: { $in: open } })
      .sort({ priorityRank: -1, dueAt: 1 })
      .limit(5),
  ]);
  res.json({
    success: true,
    message: 'Technician dashboard',
    data: {
      stats: {
        assigned: total,
        pending: byStatus[STATUS.ASSIGNED],
        active: byStatus[STATUS.ACCEPTED] + byStatus[STATUS.IN_PROGRESS],
        completed: byStatus[STATUS.RESOLVED],
        overdue,
      },
      openTasks,
    },
  });
});

const tasks = asyncHandler(async (req, res) => {
  const data = await service.listComplaints(req.user, req.query);
  res.json({ success: true, message: 'Assigned tasks', data });
});

// Only rejection takes a note, and its route validates it.
const setStatus = (status, message) =>
  asyncHandler(async (req, res) => {
    const reason = status === STATUS.REJECTED ? req.body.reason : '';
    const complaint = await service.changeStatus(req.user, req.params.id, status, reason);
    res.json({ success: true, message, data: { complaint } });
  });

module.exports = {
  dashboard,
  tasks,
  accept: setStatus(STATUS.ACCEPTED, 'Task accepted'),
  reject: setStatus(STATUS.REJECTED, 'Task rejected'),
};
