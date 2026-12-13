// Runs one complaint through its lifecycle on a RUNNING server using the seeded accounts,
// then removes the data it created.
const mongoose = require('mongoose');
const env = require('../config/env');
const { redact } = require('../config/db');

const BASE = process.env.BASE_URL || `http://localhost:${env.port}`;
const password = process.env.SEED_PASSWORD || 'FixFlow@Demo1';
let failures = 0;
let complaintId;

const check = (label, condition) => {
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}`);
  if (!condition) failures += 1;
};

const session = async (role) => {
  let cookie = '';
  const call = async (method, path, body) => {
    const res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'FixFlow', Cookie: cookie },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) [cookie] = set.split(';');
    return { status: res.status, body: await res.json() };
  };
  const login = await call('POST', '/auth/login', { email: `${role}@fixflow.demo`, password });
  if (login.status !== 200) throw new Error(`${role} login failed (run "npm run seed" first)`);
  return { call, user: login.body.data.user };
};

(async () => {
  const [admin, resident, technician] = await Promise.all(
    ['admin', 'resident', 'technician'].map(session)
  );

  let r = await resident.call('POST', '/complaints', {
    title: 'Workflow verification', description: 'Temporary complaint for verification.',
    category: 'Other', building: 'Test', floor: '0', room: '0',
  });
  check('resident creates a complaint', r.status === 201);
  complaintId = r.body.data.complaint._id;

  r = await admin.call('PATCH', `/complaints/${complaintId}/assign`, { technicianId: technician.user._id });
  check('admin assigns it', r.status === 200);
  r = await technician.call('PATCH', `/technician/tasks/${complaintId}/accept`);
  check('technician accepts', r.status === 200);
  r = await technician.call('PATCH', `/technician/tasks/${complaintId}/status`, { status: 'In Progress' });
  check('technician starts work', r.status === 200);
  r = await technician.call('PATCH', `/technician/tasks/${complaintId}/status`, { status: 'Resolved', note: 'Verified fix' });
  check('technician resolves', r.status === 200);
  r = await resident.call('POST', `/complaints/${complaintId}/feedback`, { rating: 5 });
  check('resident rates it', r.status === 200);
  r = await resident.call('PATCH', `/complaints/${complaintId}/reopen`, { reason: 'Checking reopen' });
  check('resident reopens it', r.status === 200);
  r = await resident.call('GET', `/complaints/${complaintId}/activity`);
  check('history has all 7 events', r.body.data.activity.length === 7);
  r = await admin.call('GET', '/admin/analytics');
  check('analytics aggregations run', r.status === 200 && r.body.data.monthly.length === 6);
  r = await technician.call('GET', '/notifications');
  check('technician has notifications', r.body.data.unreadCount > 0);
})()
  .catch((error) => {
    console.error(`FAILED: ${redact(error.message)}`);
    failures += 1;
  })
  .finally(async () => {
    if (complaintId) {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
      const _id = new mongoose.Types.ObjectId(complaintId);
      const { db } = mongoose.connection;
      await db.collection('complaints').deleteOne({ _id });
      await db.collection('activitylogs').deleteMany({ complaintId: _id });
      await db.collection('notifications').deleteMany({ complaintId: _id });
      await mongoose.disconnect();
    }
    console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
    process.exitCode = failures ? 1 : 0;
  });
