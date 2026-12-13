// Creates the demo accounts and sample complaints. Safe to run more than once.
const env = require('../config/env');
const { connectDB, disconnectDB, redact } = require('../config/db');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const service = require('../services/complaintService');

const password = process.env.SEED_PASSWORD || 'FixFlow@Demo1';
const account = (role, name) => ({ role, name, email: `${role}@fixflow.demo` });
const ACCOUNTS = [
  account('admin', 'Demo Admin'),
  account('resident', 'Demo Resident'),
  account('technician', 'Demo Technician'),
];

// [title, category, priority, how far through the workflow]
const SAMPLES = [
  ['Ceiling fan not working', 'Electrical', 'High', 'Pending'],
  ['Bathroom tap is leaking', 'Plumbing', 'Medium', 'Assigned'],
  ['Corridor needs cleaning', 'Cleaning', 'Low', 'Accepted'],
  ['Wi-Fi keeps disconnecting', 'Internet', 'High', 'In Progress'],
  ['No water on second floor', 'Water Supply', 'Urgent', 'Resolved'],
  ['Study chair is broken', 'Furniture', 'Low', 'Reopened'],
  ['AC is not cooling', 'Air Conditioning', 'Medium', 'Rejected'],
  ['Window latch is loose', 'Other', 'Low', 'Pending'],
];

// Uses the real service, so history and notifications match real usage.
const advance = async (id, target, { admin, resident, technician }) => {
  if (target === 'Pending') return;
  await service.assignComplaint(admin, id, technician._id);
  if (target === 'Assigned') return;
  if (target === 'Rejected') {
    await service.changeStatus(technician, id, 'Rejected', 'Needs an external AC vendor');
    return;
  }
  await service.changeStatus(technician, id, 'Accepted');
  if (target === 'Accepted') return;
  await service.changeStatus(technician, id, 'In Progress');
  if (target === 'In Progress') return;
  await service.changeStatus(technician, id, 'Resolved', 'Repaired and tested on site');
  if (target === 'Reopened') await service.reopenComplaint(resident, id, 'The problem has come back');
};

(async () => {
  env.assertValid();
  await connectDB(env.mongoUri);

  const users = {};
  for (const data of ACCOUNTS) {
    users[data.role] = (await User.findOne({ email: data.email }))
      || (await User.create({ ...data, password }));
  }

  let added = 0;
  for (const [index, [title, category, priority, target]] of SAMPLES.entries()) {
    // Includes soft-deleted ones, so a deleted sample is not recreated.
    if (await Complaint.exists({ title, reportedBy: users.resident._id })) continue;
    const complaint = await service.createComplaint(users.resident, {
      title, category, priority,
      description: `${title}. Please send someone to take a look.`,
      building: 'Block A', floor: String((index % 3) + 1), room: String(101 + index),
    });
    await advance(complaint._id, target, users);
    added += 1;
  }

  console.log(`Seed complete: ${added} complaint(s) added.`);
  console.log(`Accounts: ${ACCOUNTS.map((a) => a.email).join(', ')}`);
  console.log('Password: SEED_PASSWORD if set, otherwise the default listed in README.md.');
})()
  .catch((error) => {
    console.error(`Seed failed: ${redact(error.message)}`);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
