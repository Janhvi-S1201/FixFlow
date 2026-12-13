const service = require('../services/complaintService');
const ActivityLog = require('../models/ActivityLog');
const { storeImage } = require('../services/uploadService');
const asyncHandler = require('../utils/asyncHandler');

const send = (res, message, data, status = 200) =>
  res.status(status).json({ success: true, message, data });

const create = asyncHandler(async (req, res) => {
  // Store only after validation has passed; remove the file if saving fails.
  const image = req.file ? await storeImage(req.file) : null;
  try {
    const complaint = await service.createComplaint(req.user, { ...req.body, imageUrl: image?.url });
    send(res, 'Complaint created successfully', { complaint }, 201);
  } catch (error) {
    await image?.remove().catch(() => {});
    throw error;
  }
});

const list = asyncHandler(async (req, res) => {
  send(res, 'Complaints', await service.listComplaints(req.user, req.query));
});

const getOne = asyncHandler(async (req, res) => {
  send(res, 'Complaint', { complaint: await service.getComplaint(req.user, req.params.id) });
});

const update = asyncHandler(async (req, res) => {
  const complaint = await service.updateComplaint(req.user, req.params.id, req.body || {});
  send(res, 'Complaint updated', { complaint });
});

const remove = asyncHandler(async (req, res) => {
  await service.deleteComplaint(req.user, req.params.id);
  send(res, 'Complaint deleted', {});
});

const assign = asyncHandler(async (req, res) => {
  const complaint = await service.assignComplaint(req.user, req.params.id, req.body.technicianId);
  send(res, 'Technician assigned', { complaint });
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const complaint = status
    ? await service.changeStatus(req.user, req.params.id, status, note)
    : await service.addWorkNote(req.user, req.params.id, note);
  send(res, status ? 'Status updated' : 'Note added', { complaint });
});

const reopen = asyncHandler(async (req, res) => {
  const complaint = await service.reopenComplaint(req.user, req.params.id, req.body.reason);
  send(res, 'Complaint reopened', { complaint });
});

const feedback = asyncHandler(async (req, res) => {
  const complaint = await service.addFeedback(req.user, req.params.id, req.body);
  send(res, 'Thank you for your feedback', { complaint });
});

const activity = asyncHandler(async (req, res) => {
  const complaint = await service.findVisible(req.params.id, req.user);
  const entries = await ActivityLog.find({ complaintId: complaint._id })
    .sort({ createdAt: 1, _id: 1 })
    .populate('performedBy', 'name role');
  send(res, 'Activity history', { activity: entries });
});

module.exports = {
  create, list, getOne, update, remove, assign, updateStatus, reopen, feedback, activity,
};
