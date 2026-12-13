const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { notify, adminIds } = require('./notificationService');
const { logActivity } = require('./activityService');
const { escapeRegex, getPagination, pageInfo } = require('../utils/query');
const {
  ROLES, STATUS, PRIORITIES, SLA_HOURS, REOPEN_WINDOW_DAYS, MAX_REOPENS,
} = require('../utils/constants');

const HOUR = 3600 * 1000;
const EDITABLE = ['title', 'description', 'category'];
const PEOPLE = [
  { path: 'reportedBy', select: 'name email phone' },
  { path: 'assignedTo', select: 'name phone' },
];

const dueDate = (priority, from) => new Date(from.getTime() + SLA_HOURS[priority] * HOUR);
const priorityFields = (priority, from) => ({
  priority,
  priorityRank: PRIORITIES.indexOf(priority) + 1,
  dueAt: dueDate(priority, from),
});

// When the current SLA clock began (creation, or the latest reopening).
const clockStart = (complaint) =>
  new Date(complaint.dueAt.getTime() - SLA_HOURS[complaint.priority] * HOUR);

// What each role is allowed to see. Every complaint read goes through this.
const scopeFor = (user) => {
  const scope = { deletedAt: null };
  if (user.role === ROLES.RESIDENT) scope.reportedBy = user._id;
  if (user.role === ROLES.TECHNICIAN) scope.assignedTo = user._id;
  return scope;
};

// 404 rather than 403, so other people's complaint ids are not confirmed.
const findVisible = async (id, user, session = null) => {
  const complaint = await Complaint.findOne({ _id: id, ...scopeFor(user) }).session(session);
  if (!complaint) throw new AppError(404, 'Complaint not found');
  return complaint;
};

const inTransaction = async (work) => {
  let result;
  await mongoose.connection.transaction(async (session) => {
    result = await work(session);
  });
  return result;
};

// Writes only if status and assignee are still what the rules were checked against.
const applyChange = async (current, changes, session) => {
  const updated = await Complaint.findOneAndUpdate(
    { _id: current._id, status: current.status, assignedTo: current.assignedTo, deletedAt: null },
    { $set: changes },
    { returnDocument: 'after', runValidators: true, session }
  );
  if (!updated) throw new AppError(409, 'This complaint changed in the meantime. Reload and retry.');
  return updated;
};

const requireStatus = (complaint, allowed, action) => {
  if (!allowed.includes(complaint.status)) {
    throw new AppError(409, `Cannot ${action} a complaint that is ${complaint.status}`);
  }
};

const statusEntry = (complaint, user, action, status, note = '') => ({
  complaintId: complaint._id,
  performedBy: user._id,
  action,
  previousValue: complaint.status,
  newValue: status,
  note,
});

const createComplaint = (user, input) =>
  inTransaction(async (session) => {
    const now = new Date();
    const [complaint] = await Complaint.create(
      [{
        title: input.title,
        description: input.description,
        category: input.category,
        location: { building: input.building, floor: input.floor, room: input.room },
        imageUrl: input.imageUrl || '',
        reportedBy: user._id,
        ...priorityFields(input.priority || 'Medium', now),
      }],
      { session }
    );
    await logActivity(
      [{ complaintId: complaint._id, performedBy: user._id, action: 'complaint_created', newValue: STATUS.PENDING }],
      session
    );
    return complaint;
  });

const listComplaints = async (user, query = {}) => {
  const filter = scopeFor(user);
  for (const key of ['status', 'category', 'priority']) {
    if (query[key]) filter[key] = query[key];
  }
  if (query.assignedTo && user.role === ROLES.ADMIN) filter.assignedTo = query.assignedTo;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(`${query.from}T00:00:00.000Z`);
    if (query.to) filter.createdAt.$lte = new Date(`${query.to}T23:59:59.999Z`);
  }
  if (query.overdue === 'true') {
    filter.dueAt = { $lt: new Date() };
    // $and keeps this from overwriting an explicit status filter
    filter.$and = [{ status: { $ne: STATUS.RESOLVED } }];
  }
  if (query.search) {
    const match = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = ['title', 'description', 'location.building', 'location.room']
      .map((field) => ({ [field]: match }));
  }

  const sorts = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    priority: { priorityRank: -1, createdAt: -1 },
    due: { dueAt: 1 },
  };
  const paging = getPagination(query);
  const [items, total] = await Promise.all([
    Complaint.find(filter)
      .sort({ ...(sorts[query.sort] || sorts.newest), _id: -1 })
      .skip(paging.skip)
      .limit(paging.limit)
      .populate(PEOPLE),
    Complaint.countDocuments(filter),
  ]);
  return { items, pagination: pageInfo(paging, total) };
};

const getComplaint = async (user, id) => (await findVisible(id, user)).populate(PEOPLE);

// Residents may edit only before work has started.
const updateComplaint = (user, id, input) =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, user, session);
    requireStatus(complaint, [STATUS.PENDING], 'edit');

    const changes = {};
    const edited = [];
    for (const key of EDITABLE) {
      if (input[key] !== undefined && input[key] !== complaint[key]) {
        changes[key] = input[key];
        edited.push(key);
      }
    }
    for (const key of ['building', 'floor', 'room']) {
      if (input[key] !== undefined && input[key] !== complaint.location[key]) {
        changes[`location.${key}`] = input[key];
        edited.push(key);
      }
    }

    const entries = [];
    const base = { complaintId: complaint._id, performedBy: user._id };
    if (edited.length) {
      entries.push({ ...base, action: 'complaint_updated', note: `Edited: ${edited.join(', ')}` });
    }
    if (input.priority && input.priority !== complaint.priority) {
      Object.assign(changes, priorityFields(input.priority, clockStart(complaint)));
      entries.push({ ...base, action: 'priority_changed', previousValue: complaint.priority, newValue: input.priority });
    }
    if (!entries.length) return complaint;

    const updated = await applyChange(complaint, changes, session);
    await logActivity(entries, session);
    return updated;
  });

const deleteComplaint = (user, id) =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, user, session);
    if (user.role === ROLES.RESIDENT) requireStatus(complaint, [STATUS.PENDING], 'delete');
    await applyChange(complaint, { deletedAt: new Date() }, session);
    await logActivity([{ complaintId: complaint._id, performedBy: user._id, action: 'complaint_deleted' }], session);
  });

const assignComplaint = (admin, id, technicianId) =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, admin, session);
    requireStatus(
      complaint,
      [STATUS.PENDING, STATUS.REOPENED, STATUS.ASSIGNED, STATUS.ACCEPTED, STATUS.IN_PROGRESS],
      'assign'
    );

    const technician = await User.findOne(
      { _id: technicianId, role: ROLES.TECHNICIAN, isActive: true }, null, { session }
    );
    if (!technician) throw new AppError(400, 'Choose an active technician');

    const previous = complaint.assignedTo;
    const sameTechnician = previous && previous.equals(technician._id);
    if (sameTechnician && complaint.status !== STATUS.REOPENED) {
      throw new AppError(409, 'Already assigned to this technician');
    }
    const reassigned = Boolean(previous) && !sameTechnician;
    const oldTechnician = reassigned ? await User.findById(previous, 'name', { session }) : null;

    const updated = await applyChange(
      complaint, { assignedTo: technician._id, status: STATUS.ASSIGNED, rejectionReason: '' }, session
    );
    await logActivity([{
      complaintId: complaint._id,
      performedBy: admin._id,
      action: reassigned ? 'technician_reassigned' : 'technician_assigned',
      previousValue: oldTechnician?.name || null,
      newValue: technician.name,
      note: `Status: ${complaint.status} to ${STATUS.ASSIGNED}`,
    }], session);

    const common = { actorId: admin._id, complaint, type: 'assigned' };
    await notify({ ...common, recipients: [technician._id], message: `You were assigned "${complaint.title}"` }, session);
    await notify({ ...common, recipients: [complaint.reportedBy], message: `A technician was assigned to "${complaint.title}"` }, session);
    if (reassigned) {
      await notify({ ...common, recipients: [previous], message: `"${complaint.title}" was reassigned to someone else` }, session);
    }
    return updated;
  });

// Allowed status changes: target status -> who may do it, and from where.
const TRANSITIONS = {
  [STATUS.ACCEPTED]: { role: ROLES.TECHNICIAN, from: [STATUS.ASSIGNED], action: 'complaint_accepted', type: 'accepted' },
  [STATUS.REJECTED]: { role: ROLES.TECHNICIAN, from: [STATUS.ASSIGNED], action: 'complaint_rejected', type: 'rejected' },
  [STATUS.IN_PROGRESS]: { role: ROLES.TECHNICIAN, from: [STATUS.ACCEPTED], action: 'status_changed', type: 'status_changed' },
  [STATUS.RESOLVED]: { role: ROLES.TECHNICIAN, from: [STATUS.IN_PROGRESS], action: 'complaint_resolved', type: 'resolved' },
  [STATUS.PENDING]: { role: ROLES.ADMIN, from: [STATUS.REJECTED], action: 'status_changed', type: 'status_changed' },
};

// `note` is a rejection reason, resolution notes or a progress note, depending on the target.
const changeStatus = (user, id, status, note = '') =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, user, session);
    const rule = TRANSITIONS[status];
    if (!rule) throw new AppError(400, 'This status cannot be set directly');
    if (rule.role !== user.role) throw new AppError(403, `Your role cannot set the status to ${status}`);
    requireStatus(complaint, rule.from, `move to ${status}`);

    const changes = { status };
    if (status === STATUS.REJECTED) {
      if (!note) throw new AppError(400, 'A rejection reason is required');
      changes.rejectionReason = note;
    }
    if (status === STATUS.RESOLVED) {
      if (!note) throw new AppError(400, 'Resolution notes are required');
      changes.resolutionNotes = note;
      changes.resolvedAt = new Date();
    }
    if (status === STATUS.PENDING) changes.assignedTo = null;

    const updated = await applyChange(complaint, changes, session);
    await logActivity([statusEntry(complaint, user, rule.action, status, note)], session);

    const recipients = [];
    if (status !== STATUS.REJECTED) recipients.push(complaint.reportedBy);
    if ([STATUS.ACCEPTED, STATUS.REJECTED, STATUS.RESOLVED].includes(status)) {
      recipients.push(...(await adminIds(session)));
    }
    await notify({
      recipients, actorId: user._id, complaint, type: rule.type,
      message: `"${complaint.title}" is now ${status}`,
    }, session);
    return updated;
  });

const addWorkNote = (technician, id, note) =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, technician, session);
    requireStatus(complaint, [STATUS.ACCEPTED, STATUS.IN_PROGRESS], 'add a work note to');
    await logActivity(
      [{ complaintId: complaint._id, performedBy: technician._id, action: 'work_note_added', note }],
      session
    );
    return complaint;
  });

const reopenComplaint = (resident, id, reason) =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, resident, session);
    requireStatus(complaint, [STATUS.RESOLVED], 'reopen');
    if (Date.now() - complaint.resolvedAt.getTime() > REOPEN_WINDOW_DAYS * 24 * HOUR) {
      throw new AppError(409, `Complaints can only be reopened within ${REOPEN_WINDOW_DAYS} days`);
    }
    if (complaint.reopenCount >= MAX_REOPENS) {
      throw new AppError(409, 'Reopen limit reached. Please submit a new complaint.');
    }

    const updated = await Complaint.findOneAndUpdate(
      { _id: complaint._id, status: STATUS.RESOLVED, deletedAt: null },
      {
        $set: {
          status: STATUS.REOPENED, resolvedAt: null, resolutionNotes: '',
          dueAt: dueDate(complaint.priority, new Date()),
        },
        $inc: { reopenCount: 1 },
        $unset: { feedback: 1 },
      },
      { returnDocument: 'after', session }
    );
    if (!updated) throw new AppError(409, 'This complaint changed in the meantime. Reload and retry.');

    await logActivity(
      [statusEntry(complaint, resident, 'complaint_reopened', STATUS.REOPENED, reason)], session
    );
    await notify({
      recipients: [complaint.assignedTo, ...(await adminIds(session))],
      actorId: resident._id, complaint, type: 'reopened',
      message: `"${complaint.title}" was reopened`,
    }, session);
    return updated;
  });

const addFeedback = (resident, id, { rating, comment = '' }) =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, resident, session);
    requireStatus(complaint, [STATUS.RESOLVED], 'rate');

    const updated = await Complaint.findOneAndUpdate(
      { _id: complaint._id, status: STATUS.RESOLVED, 'feedback.rating': null },
      { $set: { feedback: { rating, comment, submittedAt: new Date() } } },
      { returnDocument: 'after', runValidators: true, session }
    );
    if (!updated) throw new AppError(409, 'Feedback was already submitted');
    await logActivity(
      [{ complaintId: complaint._id, performedBy: resident._id, action: 'feedback_submitted', newValue: rating }],
      session
    );
    return updated;
  });

const changePriority = (admin, id, priority) =>
  inTransaction(async (session) => {
    const complaint = await findVisible(id, admin, session);
    if (complaint.status === STATUS.RESOLVED) {
      throw new AppError(409, 'Cannot change the priority of a resolved complaint');
    }
    if (complaint.priority === priority) return complaint;

    const updated = await applyChange(complaint, priorityFields(priority, clockStart(complaint)), session);
    await logActivity([{
      complaintId: complaint._id, performedBy: admin._id, action: 'priority_changed',
      previousValue: complaint.priority, newValue: priority,
    }], session);
    return updated;
  });

module.exports = {
  scopeFor, createComplaint, listComplaints, getComplaint, findVisible, updateComplaint, deleteComplaint,
  assignComplaint, changeStatus, addWorkNote, reopenComplaint, addFeedback, changePriority,
};
