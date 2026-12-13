const { useTestDatabase } = require('./helpers');
const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');

useTestDatabase();

const id = () => new mongoose.Types.ObjectId();
const complaint = {
  title: 'Leaking tap',
  description: 'The bathroom tap has been leaking since morning.',
  category: 'Plumbing',
  location: { building: 'A', floor: '2', room: '204' },
  dueAt: new Date(),
};

test('complaint gets defaults and persists', async () => {
  const saved = await Complaint.create({ ...complaint, reportedBy: id() });
  const found = await Complaint.findById(saved._id);
  expect(found).toMatchObject({ status: 'Pending', priority: 'Medium', assignedTo: null });
});

test('complaint rejects unknown enum values and missing fields', async () => {
  const bad = new Complaint({ ...complaint, category: 'Roofing', status: 'Done' });
  const error = await bad.validate().catch((e) => e);
  expect(Object.keys(error.errors).sort()).toEqual(['category', 'reportedBy', 'status']);
});

test('required indexes exist', async () => {
  const indexed = (await Complaint.collection.indexes()).map((i) => Object.keys(i.key)[0]);
  expect(indexed).toEqual(
    expect.arrayContaining(['status', 'priority', 'reportedBy', 'assignedTo', 'createdAt'])
  );
});

test('activity logs cannot be edited or deleted through the model', async () => {
  const log = await ActivityLog.create({
    complaintId: id(), performedBy: id(), action: 'complaint_created',
  });
  await expect(ActivityLog.updateOne({ _id: log._id }, { action: 'x' })).rejects.toThrow('append-only');
  await expect(ActivityLog.deleteMany({})).rejects.toThrow('append-only');
  await expect(log.deleteOne()).rejects.toThrow('append-only');
  await expect(log.save()).rejects.toThrow('append-only');
  expect(await ActivityLog.countDocuments()).toBe(1);
});

test('notification defaults to unread and validates its type', async () => {
  const base = { userId: id(), complaintId: id(), message: 'Assigned to you' };
  expect((await Notification.create({ ...base, type: 'assigned' })).isRead).toBe(false);
  await expect(Notification.create({ ...base, type: 'spam' })).rejects.toThrow();
});
