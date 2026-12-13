const { useTestDatabase, post, request } = require('./helpers');
const express = require('express');
const cookieParser = require('cookie-parser');
const createApp = require('../app');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { errorHandler } = require('../middleware/errorMiddleware');
const { signToken } = require('../utils/generateToken');

useTestDatabase();

// Probe routes exist only in this test; real admin and technician APIs come later.
const probe = express();
probe.use(cookieParser());
['admin', 'technician', 'resident'].forEach((role) => {
  probe.get(`/${role}`, protect, authorize(role), (req, res) => res.json({ success: true }));
});
probe.use(errorHandler);

const createUser = (role) =>
  User.create({ name: `Test ${role}`, email: `${role}@example.com`, password: 'Secret123', role });
const cookieFor = (user) => `fixflow_token=${signToken(user._id)}`;

describe.each(['resident', 'admin', 'technician'])('%s', (role) => {
  test('can log in and reaches only its own role routes', async () => {
    await createUser(role);
    const login = await post(request(createApp()), '/api/auth/login')
      .send({ email: `${role}@example.com`, password: 'Secret123' });
    expect(login.body.data.user.role).toBe(role);

    for (const target of ['resident', 'admin', 'technician']) {
      const res = await request(probe).get(`/${target}`).set('Cookie', login.headers['set-cookie']);
      expect(res.status).toBe(target === role ? 200 : 403);
    }
  });
});

test('unauthenticated requests get 401', async () => {
  expect((await request(probe).get('/admin')).status).toBe(401);
});

test('a role change applies to an existing session', async () => {
  const user = await createUser('admin');
  const cookie = cookieFor(user);
  await User.updateOne({ _id: user._id }, { role: 'resident' });
  expect((await request(probe).get('/admin').set('Cookie', cookie)).status).toBe(403);
});
