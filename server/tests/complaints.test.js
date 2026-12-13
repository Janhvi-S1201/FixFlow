const { useTestDatabase, post, request } = require('./helpers');
const createApp = require('../app');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { signToken } = require('../utils/generateToken');

useTestDatabase();

const app = createApp();
let admin, resident, other, tech, tech2;

const make = (role, tag = role) =>
  User.create({ name: `User ${tag}`, email: `${tag}@example.com`, password: 'Secret123', role });

beforeEach(async () => {
  [admin, resident, other, tech, tech2] = await Promise.all([
    make('admin'), make('resident'), make('resident', 'other'),
    make('technician'), make('technician', 'tech2'),
  ]);
});

const call = (user, method, url, body) => {
  const req = request(app)[method](`/api${url}`)
    .set('Cookie', `fixflow_token=${signToken(user._id)}`)
    .set('X-Requested-With', 'FixFlow');
  return body ? req.send(body) : req;
};

const input = {
  title: 'Leaking tap', description: 'The bathroom tap leaks all night.',
  category: 'Plumbing', priority: 'High', building: 'A', floor: '2', room: '204',
};
const create = async (overrides = {}, user = resident) =>
  (await call(user, 'post', '/complaints', { ...input, ...overrides })).body.data.complaint;
const assign = (id, to = tech) => call(admin, 'patch', `/complaints/${id}/assign`, { technicianId: String(to._id) });
const move = (id, status, note, user = tech) =>
  call(user, 'patch', `/complaints/${id}/status`, { status, note });
const resolve = async (id) => {
  await assign(id);
  await move(id, 'Accepted');
  await move(id, 'In Progress');
  return move(id, 'Resolved', 'Replaced the washer');
};

describe('creating and editing', () => {
  test('persists with defaults, owner, due date and history', async () => {
    const res = await call(resident, 'post', '/complaints', { ...input, status: 'Resolved', reportedBy: other._id });
    expect(res.status).toBe(201);
    const saved = await Complaint.findById(res.body.data.complaint._id);
    expect(saved).toMatchObject({ status: 'Pending', priorityRank: 3 });
    expect(saved.reportedBy).toEqual(resident._id);
    // dueAt and createdAt are stamped separately, so allow a second
    expect(saved.dueAt - saved.createdAt).toBeCloseTo(48 * 3600 * 1000, -3);
    expect(await ActivityLog.countDocuments({ complaintId: saved._id })).toBe(1);
  });

  test('rejects incomplete and invalid input', async () => {
    const res = await call(resident, 'post', '/complaints', { title: 'Hi', category: 'Roofing' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['title', 'description', 'category', 'building', 'floor', 'room'])
    );
  });

  test('only residents create complaints', async () => {
    expect((await call(admin, 'post', '/complaints', input)).status).toBe(403);
  });

  test('owner edits and deletes only while pending', async () => {
    const { _id } = await create();
    const edit = await call(resident, 'put', `/complaints/${_id}`, { title: 'Leaking kitchen tap', room: '205', priority: 'Low' });
    expect(edit.body.data.complaint).toMatchObject({ title: 'Leaking kitchen tap', priority: 'Low', location: { room: '205', floor: '2' } });
    expect((await call(resident, 'put', `/complaints/${_id}`)).status).toBe(200);

    await assign(_id);
    expect((await call(resident, 'put', `/complaints/${_id}`, { title: 'Too late now' })).status).toBe(409);
    expect((await call(resident, 'delete', `/complaints/${_id}`)).status).toBe(409);
  });

  test('delete hides the complaint but keeps its history', async () => {
    const { _id } = await create();
    expect((await call(resident, 'delete', `/complaints/${_id}`)).status).toBe(200);
    expect((await call(admin, 'get', `/complaints/${_id}`)).status).toBe(404);
    expect((await call(admin, 'get', '/complaints')).body.data.pagination.total).toBe(0);
    expect(await ActivityLog.countDocuments({ complaintId: _id })).toBe(2);
  });
});

describe('access control', () => {
  test('other residents and unassigned technicians see nothing', async () => {
    const { _id } = await create();
    await assign(_id);
    for (const user of [other, tech2]) {
      expect((await call(user, 'get', `/complaints/${_id}`)).status).toBe(404);
      expect((await call(user, 'get', `/complaints/${_id}/activity`)).status).toBe(404);
      expect((await call(user, 'get', '/complaints')).body.data.items).toHaveLength(0);
    }
    expect((await call(tech2, 'patch', `/technician/tasks/${_id}/accept`)).status).toBe(404);
    expect((await move(_id, 'Accepted', undefined, tech2)).status).toBe(404);
    expect((await call(other, 'patch', `/complaints/${_id}/reopen`, { reason: 'Not mine at all' })).status).toBe(404);
  });

  test.each(['/admin/dashboard', '/admin/analytics', '/admin/residents', '/admin/technicians'])(
    'residents and technicians cannot read %s', async (url) => {
      expect((await call(resident, 'get', url)).status).toBe(403);
      expect((await call(tech, 'get', url)).status).toBe(403);
    }
  );

  test('residents cannot assign or change status', async () => {
    const { _id } = await create();
    expect((await call(resident, 'patch', `/complaints/${_id}/assign`, { technicianId: String(tech._id) })).status).toBe(403);
    expect((await move(_id, 'Resolved', 'done', resident)).status).toBe(403);
  });
});

describe('workflow', () => {
  test('full lifecycle records history and notifies', async () => {
    const { _id } = await create();
    const done = await resolve(_id);
    expect(done.body.data.complaint).toMatchObject({ status: 'Resolved', resolutionNotes: 'Replaced the washer' });

    const history = await call(resident, 'get', `/complaints/${_id}/activity`);
    expect(history.body.data.activity.map((a) => a.action)).toEqual([
      'complaint_created', 'technician_assigned', 'complaint_accepted', 'status_changed', 'complaint_resolved',
    ]);
    expect(await Notification.countDocuments({ userId: resident._id })).toBe(4);
    expect(await Notification.countDocuments({ userId: admin._id })).toBe(2);
    expect(await Notification.countDocuments({ userId: tech._id })).toBe(1);
  });

  test.each([
    ['Accepted', undefined, 409],
    ['In Progress', undefined, 409],
    ['Resolved', 'Skipping ahead', 409],
    ['Assigned', undefined, 400],
  ])('rejects the invalid move to %s', async (status, note, code) => {
    const { _id } = await create();
    await assign(_id);
    if (status === 'Accepted') await move(_id, 'Accepted');
    expect((await move(_id, status, note)).status).toBe(code);
  });

  test('rejection needs a reason, then admin returns it to Pending', async () => {
    const { _id } = await create();
    await assign(_id);
    expect((await call(tech, 'patch', `/technician/tasks/${_id}/reject`, {})).status).toBe(400);
    expect((await call(tech, 'patch', `/technician/tasks/${_id}/reject`, { reason: 'Needs a vendor' })).status).toBe(200);
    expect((await assign(_id, tech2)).status).toBe(409);
    const back = await move(_id, 'Pending', undefined, admin);
    expect(back.body.data.complaint).toMatchObject({ status: 'Pending', assignedTo: null });
    expect((await assign(_id, tech2)).status).toBe(200);
  });

  test('reassignment moves access and is recorded', async () => {
    const { _id } = await create();
    await assign(_id);
    await move(_id, 'Accepted');
    await move(_id, 'In Progress');
    expect((await assign(_id)).status).toBe(409);
    expect((await assign(_id, tech2)).body.data.complaint.status).toBe('Assigned');
    expect((await call(tech, 'get', `/complaints/${_id}`)).status).toBe(404);
    expect(await ActivityLog.countDocuments({ action: 'technician_reassigned' })).toBe(1);
  });

  test('work notes only while the task is active', async () => {
    const { _id } = await create();
    await assign(_id);
    const note = () => call(tech, 'patch', `/technician/tasks/${_id}/status`, { note: 'Ordered a part' });
    expect((await note()).status).toBe(409);
    await move(_id, 'Accepted');
    expect((await note()).status).toBe(200);
  });

  test('a failed history write rolls back the status change', async () => {
    const { _id } = await create();
    await assign(_id);
    const spy = jest.spyOn(ActivityLog, 'create').mockRejectedValueOnce(new Error('disk full'));
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = await move(_id, 'Accepted');
    spy.mockRestore();
    quiet.mockRestore();
    expect(res.status).toBe(500);
    expect((await Complaint.findById(_id)).status).toBe('Assigned');
  });

  test('simultaneous assignment: only one wins', async () => {
    const { _id } = await create();
    const results = await Promise.all([assign(_id, tech), assign(_id, tech2)]);
    const saved = await Complaint.findById(_id);
    expect(results.some((r) => r.status === 200)).toBe(true);
    // Either one is refused, or they ran one after the other and history shows both.
    const logs = await ActivityLog.countDocuments({ complaintId: _id, action: /technician_/ });
    expect(logs).toBe(results.filter((r) => r.status === 200).length);
    expect([String(tech._id), String(tech2._id)]).toContain(String(saved.assignedTo));
  });
});

describe('reopen and feedback', () => {
  const reopen = (id) => call(resident, 'patch', `/complaints/${id}/reopen`, { reason: 'Still leaking' });
  const rate = (id) => call(resident, 'post', `/complaints/${id}/feedback`, { rating: 4, comment: 'Quick' });

  test('feedback once, then reopening clears it', async () => {
    const { _id } = await create();
    expect((await rate(_id)).status).toBe(409);
    await resolve(_id);
    expect((await rate(_id)).status).toBe(200);
    expect((await rate(_id)).status).toBe(409);
    const res = await reopen(_id);
    expect(res.body.data.complaint).toMatchObject({ status: 'Reopened', reopenCount: 1, resolvedAt: null });
    expect(res.body.data.complaint.feedback?.rating).toBeUndefined();
    expect((await assign(_id)).status).toBe(200);
  });

  test.each([
    ['after the window', { resolvedAt: new Date(Date.now() - 8 * 86400000) }],
    ['after three reopens', { reopenCount: 3 }],
  ])('cannot reopen %s', async (_label, patch) => {
    const { _id } = await create();
    await resolve(_id);
    await Complaint.updateOne({ _id }, patch);
    expect((await reopen(_id)).status).toBe(409);
  });
});

describe('listing, admin tools and notifications', () => {
  test('search, filters, sorting and pagination', async () => {
    await create({ title: 'Broken fan (urgent)', category: 'Electrical', priority: 'Urgent' });
    await create({ priority: 'Low' });
    await create({ title: 'Dirty stairs', category: 'Cleaning', priority: 'Medium' });
    await create({ title: 'Not visible to first resident' }, other);
    const list = async (qs) => (await call(resident, 'get', `/complaints?${qs}`)).body.data;

    expect((await list('')).pagination.total).toBe(3);
    expect((await list('limit=2&page=2')).items).toHaveLength(1);
    expect((await list('search=(urgent)')).items).toHaveLength(1);
    expect((await list('category=Cleaning')).items).toHaveLength(1);
    expect((await list('sort=priority')).items.map((c) => c.priority)).toEqual(['Urgent', 'Medium', 'Low']);
    const today = new Date().toISOString().slice(0, 10);
    expect((await list(`from=${today}&to=${today}`)).pagination.total).toBe(3);
    await Complaint.updateOne({ category: 'Cleaning' }, { dueAt: new Date(0) });
    expect((await list('overdue=true')).pagination.total).toBe(1);
    expect((await list('overdue=true&status=Resolved')).pagination.total).toBe(0);
    for (const bad of ['limit=500', 'status=Done', 'from=2026-02-30', 'search=a&search=b']) {
      expect((await call(resident, 'get', `/complaints?${bad}`)).status).toBe(400);
    }
  });

  test('analytics reflect stored data, including an empty database', async () => {
    const empty = (await call(admin, 'get', '/admin/analytics')).body.data;
    expect(empty.resolution).toEqual({ resolved: 0, averageResolutionHours: null, averageRating: null });
    const { _id } = await create();
    await resolve(_id);
    await create();
    const data = (await call(admin, 'get', '/admin/analytics')).body.data;
    expect(data.byStatus.find((s) => s.label === 'Resolved').count).toBe(1);
    expect(data.monthly.at(-1).count).toBe(2);
    expect(data.workload.find((w) => w.name === 'User technician').resolvedTasks).toBe(1);
    const dash = (await call(admin, 'get', '/admin/dashboard')).body.data;
    expect(dash.stats.total).toBe(2);
    expect((await call(tech, 'get', '/technician/dashboard')).body.data.stats.completed).toBe(1);
  });

  test('priority change and technician management', async () => {
    const { _id } = await create();
    const res = await call(admin, 'patch', `/admin/complaints/${_id}/priority`, { priority: 'Urgent' });
    expect(res.body.data.complaint.priority).toBe('Urgent');
    await assign(_id);
    const deactivate = () => call(admin, 'patch', `/admin/technicians/${tech._id}`, { isActive: false });
    expect((await deactivate()).status).toBe(409);
    await assign(_id, tech2);
    expect((await deactivate()).status).toBe(200);
    expect((await assign(_id, tech)).status).toBe(400);
    const made = await call(admin, 'post', '/admin/technicians', { name: 'New Tech', email: 'new@example.com', password: 'Secret123' });
    expect(made.body.data.technician.role).toBe('technician');
  });

  test('users read only their own notifications', async () => {
    const { _id } = await create();
    await assign(_id);
    const mine = (await call(tech, 'get', '/notifications')).body.data;
    expect(mine.unreadCount).toBe(1);
    const id = mine.items[0]._id;
    expect((await call(other, 'patch', `/notifications/${id}/read`)).status).toBe(404);
    expect((await call(tech, 'patch', `/notifications/${id}/read`)).status).toBe(200);
    expect((await call(resident, 'patch', '/notifications/read-all')).body.data.updated).toBe(1);
  });
});

describe('image upload', () => {
  const fs = require('fs/promises');
  const { UPLOAD_DIR } = require('../services/uploadService');
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

  const send = (buffer, filename, contentType, fields = input) => {
    const req = post(request(app), '/api/complaints').set('Cookie', `fixflow_token=${signToken(resident._id)}`);
    Object.entries(fields).forEach(([k, v]) => req.field(k, v));
    return req.attach('image', buffer, { filename, contentType });
  };

  test('stores a valid image and serves it', async () => {
    const res = await send(png, 'tap.png', 'image/png');
    expect(res.status).toBe(201);
    const { imageUrl } = res.body.data.complaint;
    expect((await request(app).get(imageUrl)).status).toBe(200);
    await fs.rm(`${UPLOAD_DIR}/${imageUrl.split('/').pop()}`);
  });

  test.each([
    ['a text file', Buffer.from('hello'), 'a.txt', 'text/plain'],
    ['a disguised file', Buffer.from('<script></script>'), 'a.png', 'image/png'],
    ['a mismatched extension', png, 'a.exe', 'image/png'],
    ['an oversized file', Buffer.alloc(5 * 1024 * 1024 + 1), 'a.png', 'image/png'],
  ])('rejects %s', async (_label, buffer, filename, type) => {
    const res = await send(buffer, filename, type);
    expect(res.status).toBe(400);
    expect(await Complaint.countDocuments()).toBe(0);
  });
});
