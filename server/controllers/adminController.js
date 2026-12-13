const User = require('../models/User');
const Complaint = require('../models/Complaint');
const service = require('../services/complaintService');
const stats = require('../services/statsService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, getPagination, pageInfo } = require('../utils/query');
const { ROLES, STATUS } = require('../utils/constants');

const send = (res, message, data, status = 200) =>
  res.status(status).json({ success: true, message, data });

const dashboard = asyncHandler(async (req, res) => {
  const [summary, recent, workload] = await Promise.all([
    stats.statusSummary(),
    service.listComplaints(req.user, { limit: 5 }),
    stats.workload(),
  ]);
  send(res, 'Admin dashboard', { stats: summary, recent: recent.items, workload });
});

const analytics = asyncHandler(async (req, res) => {
  send(res, 'Analytics', await stats.analytics());
});

const technicians = asyncHandler(async (req, res) => {
  send(res, 'Technicians', { technicians: await stats.workload() });
});

const createTechnician = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (await User.exists({ email })) throw new AppError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, password, phone: phone || '', role: ROLES.TECHNICIAN });
  send(res, 'Technician created', { technician: user }, 201);
});

const setTechnicianStatus = asyncHandler(async (req, res) => {
  const technician = await User.findOne({ _id: req.params.id, role: ROLES.TECHNICIAN });
  if (!technician) throw new AppError(404, 'Technician not found');

  if (!req.body.isActive) {
    const open = await Complaint.countDocuments({
      assignedTo: technician._id,
      deletedAt: null,
      status: { $in: [STATUS.ASSIGNED, STATUS.ACCEPTED, STATUS.IN_PROGRESS] },
    });
    if (open) throw new AppError(409, `Reassign this technician's ${open} open task(s) first`);
  }
  technician.isActive = req.body.isActive;
  await technician.save();
  send(res, 'Technician updated', { technician });
});

const residents = asyncHandler(async (req, res) => {
  const filter = { role: ROLES.RESIDENT };
  if (req.query.search) {
    const match = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: match }, { email: match }];
  }
  const paging = getPagination(req.query);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1, _id: -1 }).skip(paging.skip).limit(paging.limit),
    User.countDocuments(filter),
  ]);
  send(res, 'Residents', { items, pagination: pageInfo(paging, total) });
});

const setPriority = asyncHandler(async (req, res) => {
  const complaint = await service.changePriority(req.user, req.params.id, req.body.priority);
  send(res, 'Priority updated', { complaint });
});

module.exports = {
  dashboard, analytics, technicians, createTechnician, setTechnicianStatus, residents, setPriority,
};
